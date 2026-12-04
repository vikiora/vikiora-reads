import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Search, Library, Shield, LogOut, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { LogoMark } from "./Logo";

export function SiteHeader() {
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

  return (
    <header className="no-print sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <LogoMark />
          <span className="hidden font-serif text-lg font-semibold sm:inline">vikiora Publications</span>
        </Link>
        <form
          className="relative min-w-0 flex-1"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/search", search: { q: q.trim() } });
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search ebooks"
            aria-label="Search ebooks"
            className="h-11 rounded-full bg-card pl-9"
          />
        </form>
        {ready && !user && (
          <Button asChild className="h-11 shrink-0 rounded-full">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="size-11 shrink-0 rounded-full" aria-label="Account menu">
                <UserIcon className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="truncate px-2 py-1.5 text-xs text-muted-foreground">{user.email}</div>
              <DropdownMenuItem asChild className="h-11">
                <Link to="/library"><Library className="mr-2 size-4" />My Library</Link>
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem asChild className="h-11">
                  <Link to="/admin"><Shield className="mr-2 size-4" />Admin</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="h-11" onSelect={signOut}>
                <LogOut className="mr-2 size-4" />Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground">
        © {new Date().getFullYear()} vikiora Publications · Ebooks to read online
      </div>
    </footer>
  );
}
