import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/pricing";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/orders")({ head: () => ({ meta: seo({ title: "Ebook orders — vikiora Publications", description: "Review ebook purchases and payment status.", noindex: true }) }), component: OrdersPage });

function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, user_id, provider, provider_ref, amount, currency, status, created_at, book:books(title)")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data;
    },
  });
  return (
    <div>
      <h1 className="text-2xl font-semibold">Orders</h1>
      {isLoading ? <p className="mt-6 text-muted-foreground">Loading…</p> : (data ?? []).length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">No orders yet.</p>
      ) : (
        <ul className="mt-6 divide-y rounded-xl border bg-card">
          {(data ?? []).map((o) => (
            <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{o.book?.title ?? "—"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {new Date(o.created_at).toLocaleString()} · {o.provider} · {o.provider_ref ?? o.id.slice(0, 8)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">{formatMoney(Number(o.amount), o.currency)}</p>
                <Badge variant={o.status === "paid" ? "default" : "secondary"}>{o.status}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
