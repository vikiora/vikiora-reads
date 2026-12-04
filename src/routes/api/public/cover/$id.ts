import { createFileRoute } from "@tanstack/react-router";

// Public cover images (covers are marketing images, safe to show). Only published books.
export const Route = createFileRoute("/api/public/cover/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[0-9a-f-]{36}$/.test(params.id)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: book } = await supabaseAdmin
          .from("books").select("cover_url, status").eq("id", params.id).maybeSingle();
        if (!book?.cover_url || book.status !== "published") return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage.from("covers").download(book.cover_url);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: { "content-type": data.type || "image/jpeg", "cache-control": "public, max-age=86400" },
        });
      },
    },
  },
});
