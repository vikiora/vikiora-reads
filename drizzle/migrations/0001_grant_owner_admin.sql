insert into public.admin_emails (email) values ('vikiora.ai@gmail.com') on conflict do nothing;
insert into public.user_roles (user_id, role)
select id, 'admin'::app_role from auth.users where lower(email) = 'vikiora.ai@gmail.com'
on conflict do nothing;