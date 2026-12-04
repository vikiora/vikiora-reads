import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { startCheckout, confirmCheckout } from "@/lib/payments.functions";
import { useAuth } from "@/hooks/use-auth";

type RazorpayInstance = { open: () => void; on: (event: string, callback: (value: { error: { description: string } }) => void) => void };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance } }

async function loadRazorpay() {
  if (window.Razorpay) return window.Razorpay;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); reject(new Error("Could not open payment checkout. Please try again.")); };
    document.head.appendChild(script);
  });
  if (!window.Razorpay) throw new Error("Payment checkout did not load.");
  return window.Razorpay;
}

export function BuyEbook({ bookId, slug }: { bookId: string; slug: string }) {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const checkout = useServerFn(startCheckout);
  const confirm = useServerFn(confirmCheckout);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const buy = async () => {
    if (!user) {
      sessionStorage.setItem("vk_next", `/book/${slug}`);
      await navigate({ to: "/auth" });
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      const result = await checkout({ data: { bookId } });
      if ("owned" in result) { await navigate({ to: "/read/$slug", params: { slug: result.slug } }); return; }
      if (result.provider === "dodo") {
        if (!result.url) throw new Error("Checkout is not ready.");
        window.location.assign(result.url);
        return;
      }
      const Razorpay = await loadRazorpay();
      const finish = async () => {
        try { await confirm({ data: { orderId: result.orderId } }); } catch { /* Confirmation page retries verified reads. */ }
        await navigate({ to: "/thank-you/$orderId", params: { orderId: result.orderId } });
        setBusy(false);
      };
      const instance = new Razorpay({ key: result.keyId, order_id: result.reference, amount: result.amount, currency: result.currency, name: "vikiora Publications", handler: finish, modal: { ondismiss: finish } });
      instance.on("payment.failed", (value) => toast.error(value.error.description));
      instance.open();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not start checkout.";
      setErrorMessage(message);
      toast.error(message);
      setBusy(false);
    }
  };
  return <div className="min-w-0 flex-1"><Button size="lg" disabled={!ready || busy} className="h-12 w-full rounded-full text-base" onClick={buy}><ShoppingBag className="mr-2 size-5" />{busy ? "Opening checkout…" : "Buy ebook"}</Button>{errorMessage && <p role="alert" className="mt-3 break-words text-sm text-destructive">{errorMessage}</p>}</div>;
}