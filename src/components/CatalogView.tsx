import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { CatalogResult } from "@/lib/store.functions";
import { BookCard } from "./BookCard";

export function CategoryNav({
  nav,
  activeCategory,
  activeSub,
}: {
  nav: CatalogResult["nav"];
  activeCategory?: string;
  activeSub?: string;
}) {
  const active = nav.find((c) => c.slug === activeCategory);
  const pill =
    "inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors";

  return (
    <nav id="browse-genres" aria-label="Categories" className="scroll-mt-28 space-y-2.5">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link
          to="/"
          className={`${pill} ${
            !activeCategory
              ? "border-primary bg-primary text-primary-foreground shadow-xs"
              : "border-border/80 bg-card text-foreground/85 hover:border-primary/40 hover:bg-secondary"
          }`}
        >
          All Books
        </Link>
        {nav.map((c) => (
          <Link
            key={c.id}
            to="/category/$category"
            params={{ category: c.slug }}
            className={`${pill} ${
              c.slug === activeCategory
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border/80 bg-card text-foreground/85 hover:border-primary/40 hover:bg-secondary"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>
      {active && active.subcategories.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {active.subcategories.map((s) => (
            <Link
              key={s.id}
              to="/category/$category/$subcategory"
              params={{ category: active.slug, subcategory: s.slug }}
              className={`${pill} h-9 text-xs ${
                s.slug === activeSub
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border/70 bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}

export function CatalogView({
  data,
  intro,
  headingOverride,
  showViewAllLink = false,
  footerSlot,
}: {
  data: CatalogResult;
  intro?: React.ReactNode;
  headingOverride?: string;
  showViewAllLink?: boolean;
  footerSlot?: React.ReactNode;
}) {
  const h = data.heading;
  const cat = h.kind === "category" ? h.slug : h.kind === "subcategory" ? h.parent?.slug : undefined;
  const sub = h.kind === "subcategory" ? h.slug : undefined;

  return (
    <div>
      {intro}
      <main id="explore-collection" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-[2px] w-7 rounded-full bg-accent" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {headingOverride ? (
                headingOverride
              ) : h.kind === "search" ? (
                <>Results for “{h.title}”</>
              ) : h.kind === "tag" ? (
                <>Tagged “{h.title}”</>
              ) : (
                h.title
              )}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {data.books.length} {data.books.length === 1 ? "edition" : "editions"}
            </span>
            {showViewAllLink && (
              <Link
                to="/search"
                search={{ q: "" }}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-accent"
              >
                View All Books
                <ArrowRight className="size-4" />
              </Link>
            )}
          </div>
        </div>

        {data.nav.length > 0 && (
          <div className="mt-5">
            <CategoryNav
              nav={data.nav}
              {...(cat ? { activeCategory: cat } : {})}
              {...(sub ? { activeSub: sub } : {})}
            />
          </div>
        )}

        {data.books.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/70 p-12 text-center">
            <p className="font-serif text-lg font-medium text-foreground">No ebooks here yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              New curated digital editions will appear here as soon as they are published.
            </p>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {data.books.map((b, i) => (
              <BookCard key={b.id} book={b} priority={i < 5} />
            ))}
          </div>
        )}

        {footerSlot}
      </main>
    </div>
  );
}
