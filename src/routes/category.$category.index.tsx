import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/queries";
import { CatalogView } from "@/components/CatalogView";
import { PageNotFound, StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/category/$category/")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(catalogQuery({ category: params.category })),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo({
          title: `${loaderData.heading.title} ebooks — vikiora Publications`,
          description: `Browse ${loaderData.books.length} ${loaderData.heading.title} ebooks from vikiora Publications. Read online with a free preview.`,
          url: `${loaderData.origin}/category/${loaderData.heading.slug}`,
        })
      : seo({ title: "Category — vikiora Publications", description: "Ebook category", noindex: true }),
  }),
  component: CategoryPage,
  notFoundComponent: () => <PageNotFound what="category" />,
});

function CategoryPage() {
  const { category } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQuery({ category }));
  return <StoreShell><CatalogView data={data} /></StoreShell>;
}
