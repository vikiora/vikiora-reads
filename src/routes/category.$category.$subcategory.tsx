import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/queries";
import { CatalogView } from "@/components/CatalogView";
import { PageNotFound, StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/category/$category/$subcategory")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(catalogQuery({ category: params.category, subcategory: params.subcategory })),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo({
          title: `${loaderData.heading.title} — ${loaderData.heading.parent?.name ?? ""} ebooks | vikiora Publications`,
          description: `Read ${loaderData.heading.title} ebooks online from vikiora Publications. ${loaderData.books.length} titles with free previews.`,
          url: `${loaderData.origin}/category/${loaderData.heading.parent?.slug}/${loaderData.heading.slug}`,
        })
      : seo({ title: "Subcategory — vikiora Publications", description: "Ebook subcategory", noindex: true }),
  }),
  component: SubPage,
  notFoundComponent: () => <PageNotFound what="subcategory" />,
});

function SubPage() {
  const { category, subcategory } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQuery({ category, subcategory }));
  return <StoreShell><CatalogView data={data} /></StoreShell>;
}
