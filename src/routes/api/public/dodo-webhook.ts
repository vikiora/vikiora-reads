import { createFileRoute } from "@tanstack/react-router";
import { Webhook } from "standardwebhooks";
import { z } from "zod";

export const Route = createFileRoute("/api/public/dodo-webhook")({ server: { handlers: {
  POST: async ({ request }) => {
    const secret = process.env["DODO_PAYMENTS_WEBHOOK_KEY"];
    if (!secret) return new Response("Notifications are not configured", { status: 503 });
    const raw = await request.text();
    let value: unknown;
    try { value = new Webhook(secret).verify(raw, {
      "webhook-id": request.headers.get("webhook-id") ?? "",
      "webhook-signature": request.headers.get("webhook-signature") ?? "",
      "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
    }); } catch { return new Response("Invalid signature", { status: 401 }); }
    const event = z.object({ type: z.string().max(100), data: z.object({ metadata: z.record(z.string(), z.string()).optional() }) }).safeParse(value);
    if (!event.success) return new Response("Invalid notification", { status: 400 });
    if (event.data.type !== "payment.succeeded") return new Response("ok");
    const orderId = z.uuid().safeParse(event.data.data.metadata?.["orderId"]);
    if (!orderId.success) return new Response("ok");
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order, error } = await supabaseAdmin.from("orders").select("id").eq("provider", "dodo").eq("id", orderId.data).maybeSingle();
      if (error) throw error;
      if (order) { const { verifyOrder } = await import("@/lib/payments.server"); await verifyOrder(order.id); }
      return new Response("ok");
    } catch (error) { console.error("Dodo notification failed", error); return new Response("Verification unavailable", { status: 503 }); }
  },
} } });