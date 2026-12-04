import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { confirmCheckout } from "@/lib/payments.functions";
import { formatMoney } from "@/lib/pricing";
import { seo } from "@/lib/seo";
import { StoreShell } from "@/components/StoreShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/thank-you/$orderId")({
  head: () => ({ meta: seo({ title: "Order confirmation — vikiora Publications", description: "Your ebook payment status and reading access.", noindex: true }) }),
  component: ThankYou,
});

function ThankYou() {
  const { orderId } = Route.useParams();
  const confirm = useServerFn(confirmCheckout);
  const client = useQueryClient();
  const result = useQuery({ queryKey: ["checkout", orderId], queryFn: () => confirm({ data: { orderId } }), retry: false,
    refetchInterval: (query) => query.state.data?.status === "pending" && query.state.dataUpdateCount < 12 ? 5000 : false });
  const order = result.data;
  const paid = order?.status === "paid";
  useEffect(() => { if (paid) { void client.invalidateQueries({ queryKey: ["library"] }); void client.invalidateQueries({ queryKey: ["owned"] }); } }, [paid, client]);
  return <StoreShell><main className="mx-auto max-w-xl px-4 py-12 text-center">
    {paid ? <CheckCircle2 className="mx-auto size-12 text-primary" /> : <Clock3 className="mx-auto size-12 text-muted-foreground" />}
    <h1 className="mt-5 text-3xl font-semibold">{paid ? "Thank you for your purchase" : result.isPending ? "Checking your payment…" : "Payment not confirmed yet"}</h1>
    {result.error && <p role="alert" className="mt-4 text-destructive">{result.error instanceof Error ? result.error.message : "Unable to check payment."}</p>}
    {order && <><h2 className="mt-4 text-xl">{order.title}</h2><p className="mt-2 text-muted-foreground">{formatMoney(order.amount, order.currency)} · {order.provider === "razorpay" ? "Razorpay" : "Dodo Payments"}{order.mode === "sandbox" ? " · Test payment" : ""}</p>
      <p className="mt-5 text-muted-foreground">{paid ? "Your ebook is now in My Library." : "If you completed payment, please check again. No payment has been confirmed for this order."}</p></>}
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      {paid && order?.slug ? <Button asChild size="lg"><Link to="/read/$slug" params={{ slug: order.slug }}><BookOpen className="mr-2 size-5" />Start reading</Link></Button> : <Button size="lg" disabled={result.isFetching} onClick={() => void result.refetch()}><RefreshCw className="mr-2 size-5" />Check payment</Button>}
      {!paid && order?.slug && <Button asChild variant="outline" size="lg"><Link to="/book/$slug" params={{ slug: order.slug }}>Return to ebook</Link></Button>}
      <Button asChild variant="outline" size="lg"><Link to="/library">My Library</Link></Button>
    </div>
    <p className="mt-8 break-all text-xs text-muted-foreground">Order {orderId}</p>
  </main></StoreShell>;
}