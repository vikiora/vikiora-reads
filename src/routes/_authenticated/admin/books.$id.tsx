import { createFileRoute } from "@tanstack/react-router";
import { BookForm } from "@/components/admin/BookForm";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/books/$id")({ head: () => ({ meta: seo({ title: "Edit ebook — vikiora Publications", description: "Update ebook content, metadata and pricing.", noindex: true }) }), component: EditBook });

function EditBook() {
  const { id } = Route.useParams();
  return <BookForm key={id} bookId={id} />;
}
