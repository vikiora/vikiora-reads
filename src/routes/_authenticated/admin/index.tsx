import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/")({ head: () => ({ meta: seo({ title: "Manage ebooks — vikiora Publications", description: "Manage your ebook catalogue and publication status.", noindex: true }) }), component: AdminBooks });

function AdminBooks() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-books"],
    queryFn: async () => {
      const { data, error } = await supabase.from("books").select("id, title, slug, status, page_count, updated_at").order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Books</h1>
        <Button asChild className="h-11 rounded-full"><Link to="/admin/books/new"><Plus className="mr-1 size-4" />New book</Link></Button>
      </div>
      {isLoading ? <p className="mt-6 text-muted-foreground">Loading…</p> : (
        <ul className="mt-6 divide-y rounded-xl border bg-card">
          {(data ?? []).length === 0 && <li className="p-6 text-center text-muted-foreground">No books yet. Add your first one.</li>}
          {(data ?? []).map((b) => (
            <li key={b.id}>
              <Link to="/admin/books/$id" params={{ id: b.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-secondary">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.title}</p>
                  <p className="truncate text-xs text-muted-foreground">/book/{b.slug} · {b.page_count} pages</p>
                </div>
                <Badge variant={b.status === "published" ? "default" : "secondary"}>{b.status === "published" ? "Published" : "Draft"}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
