import { Link } from "@tanstack/react-router";
import type { BookDTO } from "@/lib/store.server";
import { BookCover } from "./BookCover";
import { PriceTag } from "./PriceTag";

export function BookCard({ book, priority }: { book: BookDTO; priority?: boolean }) {
  return (
    <Link to="/book/$slug" params={{ slug: book.slug }} className="group block rounded-lg p-1 focus-visible:outline-2 focus-visible:outline-ring">
      <BookCover src={book.cover} title={book.title} priority={!!priority} className="transition-transform group-hover:-translate-y-1" />
      <h3 className="mt-3 line-clamp-2 font-serif text-base font-semibold leading-snug">{book.title}</h3>
      {book.category && <p className="mt-0.5 text-xs text-muted-foreground">{book.category.name}</p>}
      <div className="mt-1.5">
        <PriceTag price={book.price} size="sm" />
      </div>
    </Link>
  );
}
