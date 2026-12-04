import { z } from "zod";
import { minorAmount, paymentMatches, type Provider } from "./payment-rules";

export class PaymentProviderError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function providerRequest(provider: Provider, path: string, body?: unknown) {
  const key = process.env[provider === "razorpay" ? "RAZORPAY_CONNECTION_KEY" : "UDC_DODO_PAYMENTS_TEST_API_KEY"];
  const lovableKey = process.env["LOVABLE_API_KEY"];
  if (!key || !lovableKey) throw new Error("Payments are not set up yet.");
  const connector = provider === "razorpay" ? "razorpay" : "udc_dodo_payments_test";
  const response = await fetch(`https://connector-gateway.lovable.dev/${connector}/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`${provider} request failed [${response.status}]: ${text}`);
    throw new PaymentProviderError(response.status, `Payment provider request failed [${response.status}]: ${text}`);
  }
  return response.json() as Promise<unknown>;
}

export function razorpayKey() {
  const key = process.env["RAZORPAY_CONNECTION_KEY_ID"];
  if (!key) throw new Error("Razorpay is not connected.");
  return key;
}

export async function verifyOrder(orderId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order, error } = await supabaseAdmin.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error) throw error;
  if (!order) throw new Error("Order not found.");
  if (order.status === "paid" || order.status !== "pending" || !order.provider_ref) return order;
  const expected = { amount: minorAmount(Number(order.amount), order.currency), currency: order.currency };
  let paid = false;
  if (order.provider === "razorpay") {
    const r = z.object({ id: z.string(), status: z.string(), amount_paid: z.number(), currency: z.string() }).parse(
      await providerRequest("razorpay", `orders/${encodeURIComponent(order.provider_ref)}`));
    if (r.id !== order.provider_ref) throw new Error("Payment reference mismatch.");
    paid = paymentMatches({ status: r.status, amount: r.amount_paid, currency: r.currency }, expected);
    if (!paid && r.status === "attempted") {
      const payments = z.object({ items: z.array(z.object({ id: z.string(), order_id: z.string(), status: z.string(), amount: z.number(), currency: z.string() })) }).parse(
        await providerRequest("razorpay", `orders/${encodeURIComponent(order.provider_ref)}/payments`));
      const authorized = payments.items.find((p) => p.status === "authorized" && p.order_id === order.provider_ref && p.amount === expected.amount && p.currency === expected.currency);
      if (authorized) {
        const captured = z.object({ status: z.string(), amount: z.number(), currency: z.string() }).parse(await providerRequest("razorpay", `payments/${encodeURIComponent(authorized.id)}/capture`, expected));
        paid = paymentMatches(captured, expected);
      }
    }
  } else if (order.provider === "dodo") {
    const session = z.object({ id: z.string(), payment_id: z.string().nullable().optional() }).parse(await providerRequest("dodo", `checkouts/${encodeURIComponent(order.provider_ref)}`));
    if (session.id !== order.provider_ref) throw new Error("Checkout reference mismatch.");
    if (session.payment_id) {
      const p = z.object({ status: z.string().nullable(), total_amount: z.number(), currency: z.string(), metadata: z.record(z.string(), z.string()) }).parse(await providerRequest("dodo", `payments/${encodeURIComponent(session.payment_id)}`));
      paid = p.metadata["orderId"] === order.id && paymentMatches({ status: p.status, amount: p.total_amount, currency: p.currency }, expected);
    }
  }
  if (paid) {
    const { data: completed, error: completeError } = await supabaseAdmin.rpc("complete_verified_order", { _order_id: order.id, _provider_ref: order.provider_ref, _amount: Number(order.amount), _currency: order.currency });
    if (completeError) throw completeError;
    if (!completed) throw new Error("Payment verification could not be saved.");
    return { ...order, status: "paid" };
  }
  return order;
}