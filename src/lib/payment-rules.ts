export type Provider = "razorpay" | "dodo";

export function paymentProvider(country: string): Provider {
  return country === "IN" ? "razorpay" : "dodo";
}

export function minorAmount(amount: number, currency: string): number {
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const value = Math.round(amount * 10 ** digits);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error("This book does not have a valid checkout price.");
  return value;
}

export function paymentMatches(payment: { status: string | null; amount: number; currency: string }, expected: { amount: number; currency: string }) {
  return (payment.status === "paid" || payment.status === "captured" || payment.status === "succeeded") &&
    payment.amount === expected.amount && payment.currency === expected.currency;
}