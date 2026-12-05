import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { CatalogResult } from "@/lib/store.functions";
import { SiteFooter, SiteHeader } from "./SiteHeader";

export function StoreShell({
  children,
  nav,
}: {
  children: ReactNode;
  nav?: CatalogResult["nav"];
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader nav={nav} />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}

export function PageNotFound({ what = "page" }: { what?: string }) {
  return (
    <StoreShell>
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">We couldn't find that {what}</h1>
        <Link
          to="/"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-primary-foreground"
        >
          Browse ebooks
        </Link>
      </main>
    </StoreShell>
  );
}

export function PageError({ error, reset }: { error: unknown; reset: () => void }) {
  return (
    <StoreShell>
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Please try again."}
        </p>
        <button
          onClick={reset}
          className="mt-6 h-11 rounded-full bg-primary px-6 text-primary-foreground"
        >
          Try again
        </button>
      </main>
    </StoreShell>
  );
}
