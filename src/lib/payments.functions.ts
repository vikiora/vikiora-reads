import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { computeDisplayPrice } from "./pricing";
import { minorAmount, paymentProvider } from "./payment-rules";
import { getPricingContext, requestOrigin } from "./store.server";
import { PaymentProviderError, providerRequest, razorpayKey, verifyOrder } from "./payments.server";

export type Checkout = { orderId: string; provider: "razorpay" | "dodo"; reference: string; amount: number; currency: string; keyId: string | null; url: string | null; mode: string };

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ bookId: z.uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<Checkout | { owned: true; slug: string }> => {
    const { data: book, error } = await context.supabase.from("books").select("id,slug,title,status,inr_price,inr_original,usd_price,usd_original").eq("id", data.bookId).eq("status", "published").maybeSingle();
    if (error) throw error;
    if (!book) throw new Error("Book not available.");
    const { data: owned, error: ownedError } = await context.supabase.from("purchases").select("id").eq("user_id", context.userId).eq("book_id", book.id).maybeSingle();
    if (ownedError) throw ownedError;
    if (owned) return { owned: true, slug: book.slug };
    const pricing = await getPricingContext();
    const price = computeDisplayPrice(book, pricing);
    const provider = paymentProvider(pricing.country);
    const keyId = provider === "razorpay" ? razorpayKey() : null;
    const mode = keyId?.startsWith("rzp_live_") ? "live" : "sandbox";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const findPending = async () => {
      const result = await supabaseAdmin.from("orders").select("*").eq("user_id", context.userId).eq("book_id", book.id).eq("provider", provider).eq("payment_mode", mode).eq("status", "pending").maybeSingle();
      if (result.error) throw result.error;
      return result.data;
    };
    let order = await findPending();
    let created = false;
    if (!order) {
      const result = await supabaseAdmin.from("orders").insert({ user_id: context.userId, book_id: book.id, provider, payment_mode: mode, amount: price.price, currency: price.currency }).select("*").single();
      if (result.error && result.error.code !== "23505") throw result.error;
      order = result.data ?? await findPending();
      created = !!result.data;
    }
    if (!order) throw new Error("Could not create your order.");
    const amount = minorAmount(Number(order.amount), order.currency);
    if (!created && !order.provider_ref) throw new Error("Your checkout is still being prepared. Please try again shortly; do not pay twice.");
    if (created) {
      try {
      // Only the winner of the unique pending-order insert contacts the provider.
      // Ambiguous timeouts never create a second remote checkout on retry.
      if (provider === "razorpay") {
        const remote = z.object({ id: z.string(), amount: z.number(), currency: z.string() }).parse(await providerRequest(provider, "orders", { amount, currency: order.currency, receipt: order.id, notes: { orderId: order.id } }));
        if (remote.amount !== amount || remote.currency !== order.currency) throw new Error("Payment amount mismatch.");
        const result = await supabaseAdmin.from("orders").update({ provider_ref: remote.id }).eq("id", order.id).select("*").single();
        if (result.error) throw result.error;
        order = result.data;
      } else {
        const productQuery = () => supabaseAdmin.from("payment_products").select("provider_product_id").eq("book_id", book.id).eq("provider", "dodo_sandbox").eq("currency", order?.currency ?? price.currency).eq("amount_minor", amount).maybeSingle();
        let product = await productQuery();
        if (product.error) throw product.error;
        if (!product.data) {
          const remote = z.object({ product_id: z.string() }).parse(await providerRequest("dodo", "products", { name: book.title, tax_category: "e_book", price: { type: "one_time_price", currency: order.currency, price: amount, tax_inclusive: true, pay_what_you_want: false }, metadata: { bookId: book.id } }));
          const saved = await supabaseAdmin.from("payment_products").upsert({ book_id: book.id, provider: "dodo_sandbox", currency: order.currency, amount_minor: amount, provider_product_id: remote.product_id }, { onConflict: "book_id,provider,currency,amount_minor", ignoreDuplicates: true });
          if (saved.error) throw saved.error;
          product = await productQuery();
        }
        if (!product.data) throw new Error("Could not prepare ebook checkout.");
        const origin = requestOrigin();
        const remote = z.object({ session_id: z.string(), checkout_url: z.url() }).parse(await providerRequest("dodo", "checkouts", {
          product_cart: [{ product_id: product.data.provider_product_id, quantity: 1 }], billing_currency: order.currency,
          billing_address: { country: pricing.country }, metadata: { orderId: order.id },
          return_url: `${origin}/thank-you/${order.id}`, cancel_url: `${origin}/thank-you/${order.id}`,
          feature_flags: { allow_currency_selection: false, allow_discount_code: false },
        }));
        const result = await supabaseAdmin.from("orders").update({ provider_ref: remote.session_id, checkout_url: remote.checkout_url }).eq("id", order.id).select("*").single();
        if (result.error) throw result.error;
        order = result.data;
      }
      } catch (error) {
        // A definitive provider rejection created no charge; permit a fresh retry.
        // Keep ambiguous network failures pending to avoid duplicate checkouts.
        if (error instanceof PaymentProviderError && error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
          const failed = await supabaseAdmin.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending").is("provider_ref", null);
          if (failed.error) console.error("Could not save rejected checkout", failed.error);
        }
        throw error;
      }
    }
    if (!order.provider_ref) throw new Error("Checkout is not ready.");
    return { orderId: order.id, provider, reference: order.provider_ref, amount, currency: order.currency, keyId, url: order.checkout_url, mode };
  });

export const confirmCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ orderId: z.uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: own, error } = await context.supabase.from("orders").select("id,book:books(title,slug)").eq("id", data.orderId).eq("user_id", context.userId).maybeSingle();
    if (error) throw error;
    if (!own) throw new Error("Order not found.");
    const order = await verifyOrder(data.orderId);
    return { id: order.id, status: order.status, amount: Number(order.amount), currency: order.currency, provider: order.provider, mode: order.payment_mode, title: own.book?.title ?? "Ebook", slug: own.book?.slug ?? null };
  });