// Pure pricing rules (shared by server and tests). No tax is ever calculated here.

// Country -> ISO currency. Countries not listed fall back to USD.
const EURO = ["AT","BE","CY","DE","EE","ES","FI","FR","GR","HR","IE","IT","LT","LU","LV","MT","NL","PT","SI","SK"];
const MAP: Record<string, string> = {
  US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", CN: "CNY", HK: "HKD",
  SG: "SGD", MY: "MYR", ID: "IDR", TH: "THB", PH: "PHP", VN: "VND", KR: "KRW", TW: "TWD",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", IL: "ILS", TR: "TRY",
  PK: "PKR", BD: "BDT", LK: "LKR", NP: "NPR", ZA: "ZAR", NG: "NGN", KE: "KES", EG: "EGP",
  GH: "GHS", MA: "MAD", BR: "BRL", MX: "MXN", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN",
  CH: "CHF", NO: "NOK", SE: "SEK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON",
  BG: "BGN", UA: "UAH", RU: "RUB", IS: "ISK",
};
for (const c of EURO) MAP[c] = "EUR";

// Currencies normally shown without decimals.
const ZERO_DECIMAL = new Set(["JPY","KRW","VND","IDR","CLP","COP","HUF","ISK","PKR","NGN","KES","TWD","UAH","LKR","NPR","BDT","ARS"]);

export function currencyForCountry(country: string): string {
  if (country === "IN") return "INR";
  return MAP[country.toUpperCase()] ?? "USD";
}

/**
 * Friendly price ending. `ending` is the fractional part to end on (0.99 -> 14.99).
 * Always rounds up so the result is never below the converted amount.
 * Zero-decimal currencies end on 9 (e.g. 1,349 -> 1,349; 1,341 -> 1,349).
 * An ending of 0 means round up to a whole number.
 */
export function roundFriendly(amount: number, currency: string, ending: number): number {
  if (amount <= 0) return 0;
  if (ZERO_DECIMAL.has(currency)) {
    if (amount < 10) return Math.ceil(amount);
    return Math.ceil((amount + 1) / 10) * 10 - 1;
  }
  const e = Math.min(Math.max(ending, 0), 0.99);
  if (e === 0) return Math.ceil(amount);
  const base = Math.floor(amount);
  const candidate = base + e;
  const result = candidate >= amount - 1e-9 ? candidate : base + 1 + e;
  return Math.round(result * 100) / 100;
}

export type BookPrices = { inr_price: number; inr_original: number; usd_price: number; usd_original: number };
export type PricingContext = { country: string; currency: string; rate: number; multiplier: number; ending: number };
export type DisplayPrice = { currency: string; price: number; original: number; country: string };

export function computeDisplayPrice(book: BookPrices, ctx: PricingContext): DisplayPrice {
  if (ctx.country === "IN") {
    return { currency: "INR", price: Number(book.inr_price), original: Number(book.inr_original), country: "IN" };
  }
  const m = ctx.multiplier / 100;
  const conv = (usd: number) =>
    ctx.currency === "USD" && m === 1 && ctx.rate === 1
      ? roundFriendly(usd, "USD", ctx.ending)
      : roundFriendly(usd * ctx.rate * m, ctx.currency, ctx.ending);
  return {
    currency: ctx.currency,
    price: conv(Number(book.usd_price)),
    original: conv(Number(book.usd_original)),
    country: ctx.country,
  };
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: ZERO_DECIMAL.has(currency) ? 0 : 2,
      minimumFractionDigits: ZERO_DECIMAL.has(currency) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
