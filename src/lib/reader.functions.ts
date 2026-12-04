import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ReaderData = {
  bookId: string;
  title: string;
  slug: string;
  pageCount: number;
  pageWidth: number;
  pageHeight: number;
  email: string;
  pages: string[]; // index 0 = cover
  savedPage: number | null;
};

export const getReaderData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data, context }): Promise<ReaderData> => {
    const { supabase, userId, claims } = context;
    const { data: book } = await supabase
      .from("books")
      .select("id, title, slug, page_count, page_width, page_height")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!book) throw new Error("Book not found");
    const [{ data: purchase }, { data: isAdmin }] = await Promise.all([
      supabase.from("purchases").select("id").eq("book_id", book.id).eq("user_id", userId).maybeSingle(),
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    ]);
    if (!purchase && !isAdmin) throw new Error("NOT_PURCHASED");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const paths = Array.from({ length: book.page_count + 1 }, (_, i) => `${book.id}/${i}.webp`);
    // Short-lived signed access to individual page images; the PDF itself is never served.
    const { data: signed, error } = await supabaseAdmin.storage.from("book-pages").createSignedUrls(paths, 300);
    if (error) throw new Error("Could not load pages");
    const { data: progress } = await supabase
      .from("reading_progress")
      .select("page")
      .eq("book_id", book.id)
      .eq("user_id", userId)
      .maybeSingle();
    return {
      bookId: book.id,
      title: book.title,
      slug: book.slug,
      pageCount: book.page_count,
      pageWidth: book.page_width ?? 1000,
      pageHeight: book.page_height ?? 1414,
      email: typeof claims["email"] === "string" ? claims["email"] : "",
      pages: (signed ?? []).map((s) => s.signedUrl ?? ""),
      savedPage: progress?.page ?? null,
    };
  });
