import { describe, expect, it } from "vitest";
import { minorAmount, paymentMatches, paymentProvider } from "@/lib/payment-rules";

describe("ebook checkout rules", () => {
  it("uses Razorpay for India and Dodo for other countries", () => {
    expect(paymentProvider("IN")).toBe("razorpay");
    expect(paymentProvider("US")).toBe("dodo");
    expect(paymentProvider("GB")).toBe("dodo");
  });
  it("charges INR in paise without adding app tax", () => { expect(minorAmount(299, "INR")).toBe(29900); });
  it("uses each currency's minor units", () => {
    expect(minorAmount(9.99, "USD")).toBe(999);
    expect(minorAmount(1349, "JPY")).toBe(1349);
    expect(minorAmount(2.999, "KWD")).toBe(2999);
  });
  it("never unlocks a pending, failed, short or wrong-currency payment", () => {
    const expected = { amount: 29900, currency: "INR" };
    for (const status of ["pending", "failed", "authorized"]) expect(paymentMatches({ ...expected, status }, expected)).toBe(false);
    expect(paymentMatches({ amount: 29899, currency: "INR", status: "paid" }, expected)).toBe(false);
    expect(paymentMatches({ amount: 29900, currency: "USD", status: "paid" }, expected)).toBe(false);
    expect(paymentMatches({ ...expected, status: "paid" }, expected)).toBe(true);
  });
});