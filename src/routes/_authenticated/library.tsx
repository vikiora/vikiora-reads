import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({ meta: seo({ title: "My Library — vikiora Publications", description: "Your purchased ebooks.", noindex: true }) }),
  component: LibraryPage,
});

function LibraryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["library"],
    queryFn: async () => {
      const [{ data: rows, error }, { data: progress }] = await Promise.all([
        supabase.from("purchases").select("created_at, book:books(id, slug, title, page_count)").order("created_at", { ascending: false }),
        supabase.from("reading_progress").select("book_id, page"),
      ]);
      if (error) throw error;
      const prog = new Map((progress ?? []).map((p) => [p.book_id, p.page]));
      return (rows ?? []).flatMap((r) => (r.book ? [{ ...r.book, page: prog.get(r.book.id) ?? 0 }] : []));
    },
  });
  const pending = useQuery({ queryKey: ["pending-orders"], queryFn: async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return [];
    const { data: orders, error } = await supabase.from("orders").select("id,book:books(title)").eq("user_id", user.user.id).eq("status", "pending").order("created_at", { ascending: false }).limit(20);
    if (error) throw error;
    return orders ?? [];
  } });
  return (
    <StoreShell>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-3xl font-semibold">My Library</h1>
        {!!pending.data?.length && <section className="mt-6 border-b pb-6"><h2 className="font-semibold">Pending payments</h2><ul className="mt-2 space-y-2">{pending.data.map((order) => <li key={order.id}><Link to="/thank-you/$orderId" params={{ orderId: order.id }} className="inline-flex min-h-11 items-center text-primary underline">Check payment · {order.book?.title ?? "Ebook"}</Link></li>)}</ul></section>}
        {isLoading ? (
          <p className="mt-8 text-muted-foreground">Loading your books…</p>
        ) : !data || data.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed p-10 text-center">
            <p className="text-muted-foreground">You haven't bought any ebooks yet.</p>
            <Link to="/" className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-6 text-primary-foreground">Browse the store</Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {data.map((b) => (
              <Link key={b.id} to="/read/$slug" params={{ slug: b.slug }} className="group block">
                <div className="aspect-[2/3] overflow-hidden rounded-md bg-secondary shadow-book">
                  <img src={`/api/public/cover/${b.id}`} alt={`Cover of ${b.title}`} loading="lazy" className="size-full object-cover" />
                </div>
                <h2 className="mt-3 line-clamp-2 font-serif text-base font-semibold">{b.title}</h2>
                <p className="mt-1 flex items-center gap-1 text-sm text-primary">
                  <BookOpen className="size-4" />{b.page > 0 ? `Continue · page ${b.page} of ${b.page_count}` : "Start reading"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </StoreShell>
  );
}
