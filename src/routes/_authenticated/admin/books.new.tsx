import { createFileRoute } from "@tanstack/react-router";
import { BookForm } from "@/components/admin/BookForm";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/books/new")({ head: () => ({ meta: seo({ title: "Upload ebook — vikiora Publications", description: "Add an ebook to your catalogue.", noindex: true }) }), component: () => <BookForm /> });
