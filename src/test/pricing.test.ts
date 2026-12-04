import { describe, expect, it } from "vitest";
import { computeDisplayPrice, currencyForCountry, roundFriendly } from "@/lib/pricing";

const book = { inr_price: 299, inr_original: 499, usd_price: 9.99, usd_original: 14.99 };

describe("pricing", () => {
  it("India visitors see the INR prices as entered", () => {
    const p = computeDisplayPrice(book, { country: "IN", currency: "INR", rate: 83, multiplier: 100, ending: 0.99 });
    expect(p).toEqual({ currency: "INR", price: 299, original: 499, country: "IN" });
  });
  it("other countries convert USD and round to the friendly ending", () => {
    const p = computeDisplayPrice(book, { country: "GB", currency: "GBP", rate: 0.79, multiplier: 100, ending: 0.99 });
    expect(p.currency).toBe("GBP");
    expect(p.price).toBe(7.99); // 9.99*0.79 = 7.89 -> 7.99
    expect(p.original).toBe(11.99); // 11.84 -> 11.99
  });
  it("applies the per-country multiplier", () => {
    const p = computeDisplayPrice(book, { country: "DE", currency: "EUR", rate: 1, multiplier: 150, ending: 0.99 });
    expect(p.price).toBe(14.99); // 14.985 -> 14.99
  });
  it("rounds up, never down", () => {
    expect(roundFriendly(8.2, "EUR", 0.99)).toBe(8.99);
    expect(roundFriendly(8.995, "EUR", 0.99)).toBe(9.99);
    expect(roundFriendly(8.2, "EUR", 0.49)).toBe(8.49);
    expect(roundFriendly(8.6, "EUR", 0.49)).toBe(9.49);
  });
  it("zero-decimal currencies end on 9", () => {
    expect(roundFriendly(1341.2, "JPY", 0.99)).toBe(1349);
  });
  it("unknown countries use USD", () => {
    expect(currencyForCountry("ZZ")).toBe("USD");
    expect(currencyForCountry("FR")).toBe("EUR");
  });
});
