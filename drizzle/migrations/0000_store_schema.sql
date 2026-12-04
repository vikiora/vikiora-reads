
create type public.app_role as enum ('admin', 'buyer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create table public.admin_emails (email text primary key);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles (user_id, role) values (new.id, 'buyer') on conflict do nothing;
  if exists (select 1 from public.admin_emails where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);
create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  unique (category_id, slug)
);
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);
create table public.books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published')),
  inr_price numeric(10,2) not null default 0,
  inr_original numeric(10,2) not null default 0,
  usd_price numeric(10,2) not null default 0,
  usd_original numeric(10,2) not null default 0,
  free_pages int not null default 5,
  page_count int not null default 0,
  page_width int,
  page_height int,
  meta_title text not null default '',
  meta_description text not null default '',
  keywords text not null default '',
  cover_url text,
  pdf_path text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger books_touch before update on public.books for each row execute function public.touch_updated_at();
create table public.book_tags (
  book_id uuid not null references public.books(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (book_id, tag_id)
);

grant select on public.categories, public.subcategories, public.tags, public.book_tags, public.books to anon, authenticated;
grant insert, update, delete on public.categories, public.subcategories, public.tags, public.book_tags, public.books to authenticated;
grant all on public.categories, public.subcategories, public.tags, public.book_tags, public.books to service_role;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.tags enable row level security;
alter table public.book_tags enable row level security;
alter table public.books enable row level security;

create policy "public read" on public.categories for select using (true);
create policy "admin write" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.subcategories for select using (true);
create policy "admin write" on public.subcategories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.tags for select using (true);
create policy "admin write" on public.tags for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.book_tags for select using (true);
create policy "admin write" on public.book_tags for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "published read" on public.books for select using (status = 'published' or public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.books for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null references public.books(id) on delete restrict,
  provider text not null,
  provider_ref text,
  amount numeric(12,2) not null,
  currency text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null references public.books(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, book_id)
);
grant select on public.orders, public.purchases to authenticated;
grant all on public.orders, public.purchases to service_role;
alter table public.orders enable row level security;
alter table public.purchases enable row level security;
create policy "own or admin" on public.orders for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own or admin" on public.purchases for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.reading_progress (
  user_id uuid not null,
  book_id uuid not null references public.books(id) on delete cascade,
  page int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);
grant select, insert, update, delete on public.reading_progress to authenticated;
grant all on public.reading_progress to service_role;
alter table public.reading_progress enable row level security;
create policy "own progress" on public.reading_progress for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  price_ending numeric(4,2) not null default 0.99,
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1);
create table public.country_multipliers (
  country_code text primary key,
  percent numeric(6,2) not null default 100
);
create table public.fx_rates (
  currency text primary key,
  rate numeric(18,6) not null,
  updated_at timestamptz not null default now()
);
grant select on public.store_settings, public.country_multipliers, public.fx_rates to anon, authenticated;
grant insert, update, delete on public.store_settings, public.country_multipliers to authenticated;
grant all on public.store_settings, public.country_multipliers, public.fx_rates to service_role;
alter table public.store_settings enable row level security;
alter table public.country_multipliers enable row level security;
alter table public.fx_rates enable row level security;
create policy "public read" on public.store_settings for select using (true);
create policy "admin write" on public.store_settings for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.country_multipliers for select using (true);
create policy "admin write" on public.country_multipliers for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.fx_rates for select using (true);

create policy "admin covers" on storage.objects for all to authenticated
  using (bucket_id in ('covers','book-pages','book-files') and public.has_role(auth.uid(),'admin'))
  with check (bucket_id in ('covers','book-pages','book-files') and public.has_role(auth.uid(),'admin'));
