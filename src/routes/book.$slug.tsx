import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { BuyEbook } from "@/components/BuyEbook";
import { bookQuery } from "@/lib/queries";
import { BookCover } from "@/components/BookCover";
import { PriceTag } from "@/components/PriceTag";
import { PageNotFound, StoreShell } from "@/components/StoreShell";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/book/$slug")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(bookQuery(params.slug)),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: seo({ title: "Ebook — vikiora Publications", description: "Ebook", noindex: true }) };
    const { book, origin } = loaderData;
    const url = `${origin}/book/${book.slug}`;
    const image = book.cover ? `${origin}${book.cover}` : null;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Book",
      name: book.title,
      description: book.description,
      url,
      ...(image ? { image } : {}),
      bookFormat: "https://schema.org/EBook",
      ...(book.pageCount ? { numberOfPages: book.pageCount } : {}),
      publisher: { "@type": "Organization", name: "vikiora Publications" },
      ...(book.category ? { genre: book.category.name } : {}),
      keywords: book.tags.map((t) => t.name).join(", "),
      offers: {
        "@type": "Offer",
        price: book.price.price.toFixed(2),
        priceCurrency: book.price.currency,
        availability: "https://schema.org/InStock",
        url,
      },
    };
    return {
      meta: seo({ title: `${book.metaTitle} | vikiora Publications`, description: book.metaDescription, url, image, type: "book", keywords: book.keywords }),
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
    };
  },
  component: BookPage,
  notFoundComponent: () => <PageNotFound what="book" />,
});

function BookPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(bookQuery(slug));
  const { book, preview } = data;
  const { user } = useAuth();
  const owned = useQuery({
    queryKey: ["owned", book.id, user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return false;
      const { data: row } = await supabase.from("purchases").select("id").eq("book_id", book.id).eq("user_id", user.id).maybeSingle();
      return !!row;
    },
  });

  return (
    <StoreShell>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <nav className="mb-4 flex flex-wrap gap-1 text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-foreground">Home</Link>
          {book.category && (<><span>/</span><Link to="/category/$category" params={{ category: book.category.slug }} className="hover:text-foreground">{book.category.name}</Link></>)}
          {book.category && book.subcategory && (<><span>/</span><Link to="/category/$category/$subcategory" params={{ category: book.category.slug, subcategory: book.subcategory.slug }} className="hover:text-foreground">{book.subcategory.name}</Link></>)}
        </nav>
        <div className="grid gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
          <BookCover src={book.cover} title={book.title} priority className="mx-auto w-56 md:w-full" />
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{book.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Ebook · Read online{book.pageCount ? ` · ${book.pageCount} pages` : ""}
            </p>
            <div className="mt-6 rounded-xl border bg-card p-5">
              <PriceTag price={book.price} size="lg" />
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                {owned.data ? (
                  <Button asChild size="lg" className="h-12 flex-1 rounded-full text-base">
                    <Link to="/read/$slug" params={{ slug: book.slug }}><BookOpen className="mr-2 size-5" />Start reading</Link>
                  </Button>
                ) : (
                  <BuyEbook bookId={book.id} slug={book.slug} />
                )}
                {preview.length > 0 && (
                  <Button asChild variant="outline" size="lg" className="h-12 flex-1 rounded-full text-base">
                    <a href="#preview">Read free preview</a>
                  </Button>
                )}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Read online in your browser. Not downloadable.</p>
            </div>
            <div className="mt-8 whitespace-pre-line leading-relaxed">{book.description}</div>
            {book.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {book.tags.map((t) => (
                  <Link key={t.id} to="/tag/$tag" params={{ tag: t.slug }} className="inline-flex h-9 items-center rounded-full bg-secondary px-3 text-sm hover:bg-muted">
                    #{t.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
        {preview.length > 0 && (
          <section id="preview" className="mt-14 scroll-mt-20">
            <h2 className="text-2xl font-semibold">Free preview</h2>
            <p className="mt-1 text-sm text-muted-foreground">The first {preview.length} pages.</p>
            <div
              className="mt-6 space-y-4 rounded-xl bg-reader-bg p-3 sm:p-6 select-none"
              onContextMenu={(e) => e.preventDefault()}
              data-reader
            >
              {preview.map((src, i) => (
                <figure key={src} className="mx-auto max-w-2xl">
                  <img src={src} alt={`Preview page ${i + 1}`} loading="lazy" draggable={false}
                    className="pointer-events-none w-full rounded bg-card shadow-book"
                    {...(book.pageWidth && book.pageHeight ? { width: book.pageWidth, height: book.pageHeight } : {})} />
                  <figcaption className="mt-1 text-center text-xs text-muted-foreground">{i + 1}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>
    </StoreShell>
  );
}
