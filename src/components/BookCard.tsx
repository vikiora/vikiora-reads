import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import type { BookDTO } from "@/lib/store.server";
import { formatMoney } from "@/lib/pricing";
import { BookCover } from "./BookCover";

export function BookCard({ book, priority }: { book: BookDTO; priority?: boolean }) {
  const showOriginal = book.price.original > book.price.price;

  return (
    <Link
      to="/book/$slug"
      params={{ slug: book.slug }}
      className="group flex flex-col rounded-2xl border border-border/70 bg-card p-4 text-center shadow-[0_2px_12px_-4px_rgba(18,55,42,0.08)] transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_12px_28px_-10px_rgba(18,55,42,0.18)] focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="mx-auto w-full max-w-[164px]">
        <BookCover
          src={book.cover}
          title={book.title}
          priority={!!priority}
          className="transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>

      <div className="mt-4 flex flex-1 flex-col items-center">
        <h3 className="line-clamp-2 font-serif text-[1rem] font-semibold leading-snug text-foreground">
          {book.title}
        </h3>
        {book.category && (
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            {book.category.name}
          </p>
        )}

        <div className="mt-auto pt-3">
          <div className="flex items-baseline justify-center gap-1.5">
            <span className="text-base font-bold text-foreground">
              {formatMoney(book.price.price, book.price.currency)}
            </span>
            {showOriginal && (
              <s className="text-xs text-muted-foreground">
                {formatMoney(book.price.original, book.price.currency)}
              </s>
            )}
          </div>

          <span className="mt-2.5 inline-flex h-9 w-full min-w-[132px] items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
            <BookOpen className="size-3.5" />
            View Edition
          </span>
        </div>
      </div>
    </Link>
  );
}
