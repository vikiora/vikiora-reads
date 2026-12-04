import { formatMoney, type DisplayPrice } from "@/lib/pricing";

export function PriceTag({ price, size = "md" }: { price: DisplayPrice; size?: "sm" | "md" | "lg" }) {
  const big = size === "lg" ? "text-3xl" : size === "md" ? "text-lg" : "text-base";
  const showOriginal = price.original > price.price;
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className={`${big} font-semibold text-foreground`}>{formatMoney(price.price, price.currency)}</span>
        {showOriginal && (
          <s className="text-sm text-muted-foreground">{formatMoney(price.original, price.currency)}</s>
        )}
      </div>
      <p className="text-xs text-muted-foreground">plus applicable tax</p>
    </div>
  );
}
