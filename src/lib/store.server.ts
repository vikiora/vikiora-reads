import { getRequest, getRequestHeader } from "@tanstack/react-start/server";
import { supabase } from "@/integrations/supabase/client";
import { computeDisplayPrice, currencyForCountry, type DisplayPrice, type PricingContext } from "./pricing";

const DAY = 24 * 60 * 60 * 1000;

export function requestOrigin(): string {
  const req = getRequest();
  const url = new URL(req.url);
  const proto = getRequestHeader("x-forwarded-proto") ?? url.protocol.replace(":", "");
  const host = getRequestHeader("x-forwarded-host") ?? url.host;
  return `${proto}://${host}`;
}

export function visitorCountry(): string {
  const cf = getRequestHeader("cf-ipcountry");
  const cookie = getRequestHeader("cookie") ?? "";
  const override = /(?:^|;\s*)vk_country=([A-Z]{2})/.exec(cookie)?.[1];
  const c = (override ?? cf ?? "US").toUpperCase();
  return c === "XX" || c === "T1" ? "US" : c;
}

async function getRate(currency: string): Promise<number> {
  if (currency === "USD" || currency === "INR") return 1;
  const { data } = await supabase.from("fx_rates").select("rate, updated_at").eq("currency", currency).maybeSingle();
  if (data && Date.now() - new Date(data.updated_at).getTime() < DAY) return Number(data.rate);
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (res.ok) {
      const json = (await res.json()) as { rates?: Record<string, number> };
      const rates = json.rates ?? {};
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const now = new Date().toISOString();
      await supabaseAdmin
        .from("fx_rates")
        .upsert(Object.entries(rates).map(([c, r]) => ({ currency: c, rate: r, updated_at: now })));
      const r = rates[currency];
      if (r) return r;
    }
  } catch (e) {
    console.error("fx refresh failed", e);
  }
  return data ? Number(data.rate) : 1;
}

export async function getPricingContext(): Promise<PricingContext> {
  const country = visitorCountry();
  let currency = currencyForCountry(country);
  const [{ data: settings }, { data: mult }] = await Promise.all([
    supabase.from("store_settings").select("price_ending").eq("id", 1).maybeSingle(),
    supabase.from("country_multipliers").select("percent").eq("country_code", country).maybeSingle(),
  ]);
  let rate = await getRate(currency);
  if (rate === 1 && currency !== "USD" && currency !== "INR") currency = "USD";
  if (currency === "USD") rate = 1;
  return {
    country,
    currency,
    rate,
    multiplier: mult ? Number(mult.percent) : 100,
    ending: settings ? Number(settings.price_ending) : 0.99,
  };
}

export const BOOK_SELECT =
  "id, slug, title, description, status, inr_price, inr_original, usd_price, usd_original, free_pages, page_count, page_width, page_height, meta_title, meta_description, keywords, cover_url, published_at, updated_at, category:categories(id,name,slug), subcategory:subcategories(id,name,slug), book_tags(tag:tags(id,name,slug))";

export type Ref = { id: string; name: string; slug: string };
export type BookDTO = {
  id: string;
  slug: string;
  title: string;
  description: string;
  freePages: number;
  pageCount: number;
  pageWidth: number | null;
  pageHeight: number | null;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  cover: string | null;
  publishedAt: string | null;
  category: Ref | null;
  subcategory: Ref | null;
  tags: Ref[];
  price: DisplayPrice;
};

type Row = {
  id: string; slug: string; title: string; description: string; inr_price: number; inr_original: number;
  usd_price: number; usd_original: number; free_pages: number; page_count: number; page_width: number | null;
  page_height: number | null; meta_title: string; meta_description: string; keywords: string; cover_url: string | null;
  published_at: string | null; updated_at: string; category: Ref | null; subcategory: Ref | null;
  book_tags: { tag: Ref | null }[];
};

export function coverPath(id: string, updatedAt: string, hasCover: boolean): string | null {
  return hasCover ? `/api/public/cover/${id}?v=${encodeURIComponent(updatedAt)}` : null;
}

export function toDTO(r: Row, ctx: PricingContext): BookDTO {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    freePages: r.free_pages,
    pageCount: r.page_count,
    pageWidth: r.page_width,
    pageHeight: r.page_height,
    metaTitle: r.meta_title || r.title,
    metaDescription: r.meta_description || r.description.slice(0, 155),
    keywords: r.keywords,
    cover: coverPath(r.id, r.updated_at, !!r.cover_url),
    publishedAt: r.published_at,
    category: r.category,
    subcategory: r.subcategory,
    tags: r.book_tags.map((t) => t.tag).filter((t): t is Ref => !!t),
    price: computeDisplayPrice(r, ctx),
  };
}

export async function loadPublishedBooks(ctx: PricingContext): Promise<BookDTO[]> {
  const { data, error } = await supabase
    .from("books")
    .select(BOOK_SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Row[]).map((r) => toDTO(r, ctx));
}

export type NavCategory = Ref & { subcategories: Ref[] };

export async function loadNav(): Promise<NavCategory[]> {
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, subcategories(id, name, slug)")
    .order("name");
  return ((data ?? []) as NavCategory[]).map((c) => ({
    ...c,
    subcategories: [...c.subcategories].sort((a, b) => a.name.localeCompare(b.name)),
  }));
}

export function matchesQuery(b: BookDTO, q: string): boolean {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = [b.title, b.description, b.category?.name, b.subcategory?.name, ...b.tags.map((t) => t.name)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return terms.every((t) => hay.includes(t));
}
