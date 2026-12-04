import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/public/razorpay-webhook")({ server: { handlers: {
  POST: async ({ request }) => {
    const parsed = z.object({ payload: z.object({
      payment: z.object({ entity: z.object({ order_id: z.string().max(100) }) }).optional(),
      order: z.object({ entity: z.object({ id: z.string().max(100) }) }).optional(),
    }) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response("Invalid notification", { status: 400 });
    const ref = parsed.data.payload.payment?.entity.order_id ?? parsed.data.payload.order?.entity.id;
    if (!ref) return new Response("ok");
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: order, error } = await supabaseAdmin.from("orders").select("id").eq("provider", "razorpay").eq("provider_ref", ref).maybeSingle();
      if (error) throw error;
      // The untrusted event only identifies an existing checkout. Provider API reads
      // are proof of payment; the gateway never exposes a signing secret.
      if (order) { const { verifyOrder } = await import("@/lib/payments.server"); await verifyOrder(order.id); }
      return new Response("ok");
    } catch (error) { console.error("Razorpay notification failed", error); return new Response("Verification unavailable", { status: 503 }); }
  },
} } });