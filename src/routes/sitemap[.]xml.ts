import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const { supabase } = await import("@/integrations/supabase/client");
        const [books, cats, tags] = await Promise.all([
          supabase.from("books").select("slug, updated_at, book_tags(tag:tags(slug))").eq("status", "published"),
          supabase.from("categories").select("slug, subcategories(slug)"),
          supabase.from("tags").select("slug"),
        ]);
        const usedTags = new Set((books.data ?? []).flatMap((b) => b.book_tags.map((t) => t.tag?.slug).filter(Boolean)));
        const urls: { loc: string; lastmod?: string }[] = [{ loc: `${origin}/` }];
        for (const b of books.data ?? []) urls.push({ loc: `${origin}/book/${b.slug}`, lastmod: b.updated_at });
        for (const c of cats.data ?? []) {
          urls.push({ loc: `${origin}/category/${c.slug}` });
          for (const s of c.subcategories) urls.push({ loc: `${origin}/category/${c.slug}/${s.slug}` });
        }
        for (const t of tags.data ?? []) if (usedTags.has(t.slug)) urls.push({ loc: `${origin}/tag/${t.slug}` });
        const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : ""}</url>`)
          .join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
      },
    },
  },
});
