import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Gem,
  Gift,
  Leaf,
  ShieldCheck,
  Star,
} from "lucide-react";
import { catalogQuery } from "@/lib/queries";
import { CatalogView } from "@/components/CatalogView";
import { PageError, StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery({})),
  head: () => ({
    meta: seo({
      title: "Vikiora Reads — Read More. Discover More.",
      description:
        "Explore an editorial collection of immersive literary worlds from Vikiora Reads, designed for the modern digital reader.",
    }),
  }),
  component: Home,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <PageError
        error={error}
        reset={() => {
          router.invalidate();
          reset();
        }}
      />
    );
  },
});

function HeroBanner() {
  return (
    <section className="relative overflow-hidden border-b border-border/70 bg-[#FAF7F0]">
      {/* Sunlit editorial background photograph */}
      <img
        src="/hero-banner.jpg"
        alt="Sunlit desk with hardcover books, Vikiora Reads mug, and digital tablet"
        className="pointer-events-none absolute inset-0 size-full object-cover object-right opacity-95"
        fetchPriority="high"
      />
      {/* Left warm-ivory editorial fade for crisp headline contrast */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF7F0] via-[#FAF7F0]/94 via-45% to-[#FAF7F0]/15 sm:via-42% lg:via-40% lg:to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="max-w-xl">
          <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#12372A] sm:text-5xl lg:text-[3.35rem]">
            Curated Stories,
            <br />
            Crafted for{" "}
            <span className="text-[#C87D16]">Digital Reading.</span>
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-[#2C473B]/90 sm:text-lg">
            Explore an editorial collection of immersive literary worlds,
            designed for the modern reader.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <a
              href="#explore-collection"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#12372A] px-6 text-sm font-semibold text-[#FAF7F0] shadow-sm transition-colors hover:bg-[#194A39]"
            >
              Explore Collection
              <ArrowRight className="size-4" />
            </a>
            <a
              href="#browse-genres"
              className="inline-flex h-11 items-center rounded-full border border-[#12372A]/45 bg-[#FAF7F0]/80 px-6 text-sm font-semibold text-[#12372A] backdrop-blur-xs transition-colors hover:border-[#12372A] hover:bg-[#FAF7F0]"
            >
              Browse Genres
            </a>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs font-medium text-[#12372A]/85 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="size-4 text-[#12372A]" />
              Instant Access
            </span>
            <span className="hidden h-4 w-px bg-[#12372A]/25 sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-[#12372A]" />
              Secure Payment
            </span>
            <span className="hidden h-4 w-px bg-[#12372A]/25 sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Gem className="size-4 text-[#12372A]" />
              Premium Quality
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ValueHighlightsBar() {
  const items = [
    {
      icon: BookOpen,
      title: "A World of Knowledge",
      subtitle: "at Your Fingertips",
    },
    {
      icon: Gift,
      title: "Perfect for Gifting",
      subtitle: "Share the Joy of Reading",
    },
    {
      icon: Star,
      title: "Trusted by Thousands",
      subtitle: "of Modern Readers",
    },
    {
      icon: Leaf,
      title: "Read Sustainably",
      subtitle: "Go Digital Anywhere",
    },
  ];

  return (
    <section
      aria-label="Why Vikiora Reads"
      className="mt-14 rounded-2xl border border-border/70 bg-secondary/85 px-6 py-6 shadow-xs"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-border/80">
        {items.map(({ icon: Icon, title, subtitle }) => (
          <div key={title} className="flex items-center gap-3.5 lg:justify-center lg:px-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight text-foreground">{title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Home() {
  const { data } = useSuspenseQuery(catalogQuery({}));

  return (
    <StoreShell nav={data.nav}>
      <CatalogView
        data={data}
        intro={<HeroBanner />}
        headingOverride="Featured Editions"
        showViewAllLink
        footerSlot={<ValueHighlightsBar />}
      />
    </StoreShell>
  );
}
