import { queryOptions } from "@tanstack/react-query";
import { getBookPage, getCatalog } from "./store.functions";

type CatalogArgs = { category?: string; subcategory?: string; tag?: string; q?: string };

export const catalogQuery = (args: CatalogArgs) =>
  queryOptions({ queryKey: ["catalog", args], queryFn: () => getCatalog({ data: args }), staleTime: 60_000 });

export const bookQuery = (slug: string) =>
  queryOptions({ queryKey: ["book", slug], queryFn: () => getBookPage({ data: { slug } }), staleTime: 60_000 });
