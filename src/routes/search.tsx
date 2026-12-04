import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/queries";
import { CatalogView } from "@/components/CatalogView";
import { StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/search")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s["q"] === "string" ? s["q"].slice(0, 200) : "" }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(catalogQuery({ q: deps.q })),
  head: ({ match }) => ({
    meta: seo({
      title: `Search “${match.search.q}” — vikiora Publications`,
      description: "Search ebooks by title, description, category and tags.",
      noindex: true,
    }),
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const { data } = useSuspenseQuery(catalogQuery({ q }));
  return <StoreShell><CatalogView data={data} /></StoreShell>;
}
