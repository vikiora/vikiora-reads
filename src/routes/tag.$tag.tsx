import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/queries";
import { CatalogView } from "@/components/CatalogView";
import { PageNotFound, StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tag/$tag")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(catalogQuery({ tag: params.tag })),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo({
          title: `Ebooks tagged ${loaderData.heading.title} — vikiora Publications`,
          description: `${loaderData.books.length} ebooks about ${loaderData.heading.title}. Read online with a free preview.`,
          url: `${loaderData.origin}/tag/${loaderData.heading.slug}`,
        })
      : seo({ title: "Tag — vikiora Publications", description: "Ebook tag", noindex: true }),
  }),
  component: TagPage,
  notFoundComponent: () => <PageNotFound what="tag" />,
});

function TagPage() {
  const { tag } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQuery({ tag }));
  return <StoreShell><CatalogView data={data} /></StoreShell>;
}
