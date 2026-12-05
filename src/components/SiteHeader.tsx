import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import {
  BookOpen,
  Headphones,
  Library,
  LogOut,
  Search,
  Shield,
  ShieldCheck,
  User as UserIcon,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { CatalogResult } from "@/lib/store.functions";
import { BrandLogo } from "./Logo";

export function SiteHeader({ nav }: { nav?: CatalogResult["nav"] }) {
  const { user, isAdmin, ready } = useAuth();
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  const quickCategories = (nav ?? []).slice(0, 5);

  return (
    <div className="no-print sticky top-0 z-40">
      {/* Top Forest-Green Announcement Bar */}
      <div className="bg-[#12372A] text-[#FAF7F0]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-2 font-medium tracking-wide">
            <BookOpen className="size-3.5 text-[#E59829]" />
            <span>Read More. Discover More.</span>
          </div>
          <div className="hidden items-center gap-5 text-[#FAF7F0]/90 sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#E59829]" />
              Secure Checkout
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="size-3.5 text-[#E59829]" />
              Instant Access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Headphones className="size-3.5 text-[#E59829]" />
              24/7 Support
            </span>
          </div>
        </div>
      </div>

      {/* Main Warm Ivory Navbar */}
      <header className="border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6">
          <Link to="/" className="shrink-0 focus-visible:outline-2 focus-visible:outline-ring">
            <BrandLogo size="md" />
          </Link>

          {/* Pill Search Bar with Forest-Green Circular Button */}
          <form
            className="relative flex min-w-0 flex-1 items-center max-w-md lg:max-w-lg"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/search", search: { q: q.trim() } });
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search titles, authors, genres..."
              aria-label="Search ebooks"
              className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-12 text-sm text-foreground shadow-xs placeholder:text-muted-foreground/80 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-1 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Search className="size-4" />
            </button>
          </form>

          {/* Quick Category Links (Desktop) */}
          {quickCategories.length > 0 && (
            <nav
              aria-label="Quick categories"
              className="hidden items-center gap-2.5 text-sm font-medium text-foreground/85 xl:flex"
            >
              {quickCategories.map((c, idx) => (
                <Fragment key={c.id}>
                  {idx > 0 && <span className="text-border" aria-hidden="true">|</span>}
                  <Link
                    to="/category/$category"
                    params={{ category: c.slug }}
                    className="whitespace-nowrap transition-colors hover:text-accent"
                  >
                    {c.name}
                  </Link>
                </Fragment>
              ))}
            </nav>
          )}

          {/* Right Actions */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {user && (
              <Link
                to="/library"
                title="My Library"
                aria-label="My Library"
                className="relative inline-flex size-10 items-center justify-center rounded-full text-foreground/85 transition-colors hover:bg-secondary hover:text-primary"
              >
                <Library className="size-5" />
              </Link>
            )}

            {ready && !user && (
              <Button
                asChild
                className="h-10 shrink-0 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Link to="/auth">Sign in</Link>
              </Button>
            )}

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 rounded-full border-border bg-card hover:bg-secondary"
                    aria-label="Account menu"
                  >
                    <UserIcon className="size-4.5 text-primary" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="truncate px-2 py-1.5 text-xs text-muted-foreground">{user.email}</div>
                  <DropdownMenuItem asChild className="h-10">
                    <Link to="/library">
                      <Library className="mr-2 size-4" />
                      My Library
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild className="h-10">
                      <Link to="/admin">
                        <Shield className="mr-2 size-4" />
                        Admin
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem className="h-10" onSelect={signOut}>
                    <LogOut className="mr-2 size-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t border-border/80 bg-secondary/60">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
        <BrandLogo showTagline size="sm" />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link to="/" className="transition-colors hover:text-primary">
            Explore Collection
          </Link>
          <Link to="/search" search={{ q: "" }} className="transition-colors hover:text-primary">
            Search Books
          </Link>
          <Link to="/library" className="transition-colors hover:text-primary">
            My Library
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Vikiora Reads · All rights reserved
        </p>
      </div>
    </footer>
  );
}
