import { Link } from "@tanstack/react-router";
import type { CatalogResult } from "@/lib/store.functions";
import { BookCard } from "./BookCard";

export function CategoryNav({ nav, activeCategory, activeSub }: { nav: CatalogResult["nav"]; activeCategory?: string; activeSub?: string }) {
  const active = nav.find((c) => c.slug === activeCategory);
  const pill = "inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-sm transition-colors";
  return (
    <nav aria-label="Categories" className="space-y-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link to="/" className={`${pill} ${!activeCategory ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>All</Link>
        {nav.map((c) => (
          <Link key={c.id} to="/category/$category" params={{ category: c.slug }}
            className={`${pill} ${c.slug === activeCategory ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>
            {c.name}
          </Link>
        ))}
      </div>
      {active && active.subcategories.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {active.subcategories.map((s) => (
            <Link key={s.id} to="/category/$category/$subcategory" params={{ category: active.slug, subcategory: s.slug }}
              className={`${pill} ${s.slug === activeSub ? "border-accent bg-accent text-accent-foreground" : "bg-background hover:bg-secondary"}`}>
              {s.name}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}

export function CatalogView({ data, intro }: { data: CatalogResult; intro?: React.ReactNode }) {
  const h = data.heading;
  const cat = h.kind === "category" ? h.slug : h.kind === "subcategory" ? h.parent?.slug : undefined;
  const sub = h.kind === "subcategory" ? h.slug : undefined;
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      {intro}
      <CategoryNav nav={data.nav} {...(cat ? { activeCategory: cat } : {})} {...(sub ? { activeSub: sub } : {})} />
      <div className="mt-6 flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold sm:text-3xl">
          {h.kind === "search" ? <>Results for “{h.title}”</> : h.kind === "tag" ? <>Tagged “{h.title}”</> : h.title}
        </h1>
        <span className="shrink-0 text-sm text-muted-foreground">{data.books.length} {data.books.length === 1 ? "book" : "books"}</span>
      </div>
      {data.books.length === 0 ? (
        <p className="mt-10 rounded-lg border border-dashed p-10 text-center text-muted-foreground">No ebooks here yet.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {data.books.map((b, i) => <BookCard key={b.id} book={b} priority={i < 4} />)}
        </div>
      )}
    </main>
  );
}
