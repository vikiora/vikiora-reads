// Browser-side helpers for admins (RLS allows admin writes).
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "./slug";

export async function ensureCategory(name: string): Promise<string | null> {
  const n = name.trim();
  if (!n) return null;
  const slug = slugify(n);
  const { data } = await supabase.from("categories").select("id").eq("slug", slug).maybeSingle();
  if (data) return data.id;
  const { data: ins, error } = await supabase.from("categories").insert({ name: n, slug }).select("id").single();
  if (error) throw error;
  return ins.id;
}

export async function ensureSubcategory(categoryId: string | null, name: string): Promise<string | null> {
  const n = name.trim();
  if (!n || !categoryId) return null;
  const slug = slugify(n);
  const { data } = await supabase.from("subcategories").select("id").eq("category_id", categoryId).eq("slug", slug).maybeSingle();
  if (data) return data.id;
  const { data: ins, error } = await supabase.from("subcategories").insert({ name: n, slug, category_id: categoryId }).select("id").single();
  if (error) throw error;
  return ins.id;
}

export async function ensureTags(names: string[]): Promise<string[]> {
  const ids: string[] = [];
  const seen = new Set<string>();
  for (const raw of names) {
    const n = raw.trim();
    const slug = slugify(n);
    if (!n || seen.has(slug)) continue;
    seen.add(slug);
    const { data } = await supabase.from("tags").select("id").eq("slug", slug).maybeSingle();
    if (data) { ids.push(data.id); continue; }
    const { data: ins, error } = await supabase.from("tags").insert({ name: n, slug }).select("id").single();
    if (error) throw error;
    ids.push(ins.id);
  }
  return ids;
}

export async function uniqueBookSlug(title: string, excludeId?: string): Promise<string> {
  const base = slugify(title);
  let slug = base;
  for (let i = 2; i < 100; i++) {
    let q = supabase.from("books").select("id").eq("slug", slug);
    if (excludeId) q = q.neq("id", excludeId);
    const { data } = await q.maybeSingle();
    if (!data) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}
