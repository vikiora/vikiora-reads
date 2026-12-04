import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import {
  getPricingContext, loadNav, loadPublishedBooks, matchesQuery, requestOrigin, type BookDTO, type NavCategory, type Ref,
} from "./store.server";

export type CatalogResult = {
  origin: string;
  nav: NavCategory[];
  books: BookDTO[];
  heading: { kind: "home" | "category" | "subcategory" | "tag" | "search"; title: string; parent?: Ref; slug?: string };
};

export const getCatalog = createServerFn({ method: "GET" })
  .inputValidator((d) =>
    z
      .object({
        category: z.string().max(120).optional(),
        subcategory: z.string().max(120).optional(),
        tag: z.string().max(120).optional(),
        q: z.string().max(200).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<CatalogResult> => {
    const ctx = await getPricingContext();
    const [nav, all] = await Promise.all([loadNav(), loadPublishedBooks(ctx)]);
    const origin = requestOrigin();
    if (data.category) {
      const cat = nav.find((c) => c.slug === data.category);
      if (!cat) throw notFound();
      if (data.subcategory) {
        const sub = cat.subcategories.find((s) => s.slug === data.subcategory);
        if (!sub) throw notFound();
        return {
          origin, nav,
          books: all.filter((b) => b.subcategory?.id === sub.id),
          heading: { kind: "subcategory", title: sub.name, parent: cat, slug: sub.slug },
        };
      }
      return { origin, nav, books: all.filter((b) => b.category?.id === cat.id), heading: { kind: "category", title: cat.name, slug: cat.slug } };
    }
    if (data.tag) {
      const books = all.filter((b) => b.tags.some((t) => t.slug === data.tag));
      const tag = books[0]?.tags.find((t) => t.slug === data.tag);
      if (!tag) throw notFound();
      return { origin, nav, books, heading: { kind: "tag", title: tag.name, slug: tag.slug } };
    }
    if (data.q && data.q.trim()) {
      const q = data.q.trim();
      return { origin, nav, books: all.filter((b) => matchesQuery(b, q)), heading: { kind: "search", title: q } };
    }
    return { origin, nav, books: all, heading: { kind: "home", title: "All ebooks" } };
  });

export type BookPageResult = { origin: string; nav: NavCategory[]; book: BookDTO; preview: string[] };

export const getBookPage = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<BookPageResult> => {
    const ctx = await getPricingContext();
    const [nav, all] = await Promise.all([loadNav(), loadPublishedBooks(ctx)]);
    const book = all.find((b) => b.slug === data.slug);
    if (!book) throw notFound();
    let preview: string[] = [];
    const count = Math.min(book.freePages, book.pageCount);
    if (count > 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      // page 0 is the cover; free pages are 1..count
      const paths = Array.from({ length: count }, (_, i) => `${book.id}/${i + 1}.webp`);
      const { data: signed } = await supabaseAdmin.storage.from("book-pages").createSignedUrls(paths, 600);
      preview = (signed ?? []).map((s) => s.signedUrl).filter((u): u is string => !!u);
    }
    return { origin: requestOrigin(), nav, book, preview };
  });
