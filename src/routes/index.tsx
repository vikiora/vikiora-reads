import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/queries";
import { CatalogView } from "@/components/CatalogView";
import { PageError, StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery({})),
  head: () => ({
    meta: seo({
      title: "vikiora Publications — Ebooks to read online",
      description: "Browse ebooks from vikiora Publications by category and read them online on your phone, tablet or computer.",
    }),
  }),
  component: Home,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return <PageError error={error} reset={() => { router.invalidate(); reset(); }} />;
  },
});

function Home() {
  const { data } = useSuspenseQuery(catalogQuery({}));
  return (
    <StoreShell>
      <CatalogView
        data={data}
        intro={
          <section className="mb-6 rounded-2xl bg-secondary px-5 py-8 sm:px-10 sm:py-12">
            <p className="text-sm font-medium uppercase tracking-widest text-accent">vikiora Publications</p>
            <h1 className="mt-2 max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">Good books, ready to read the moment you buy.</h1>
            <p className="mt-3 max-w-lg text-muted-foreground">Read online on any device. Start with a free preview of every title.</p>
          </section>
        }
      />
    </StoreShell>
  );
}
