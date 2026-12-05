import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/Logo";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: seo({
      title: "Sign in — Vikiora Reads",
      description: "Sign in with Google to read your ebooks.",
      noindex: true,
    }),
  }),
  component: AuthPage,
});

const GOOGLE_SVG = (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
  </svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const handledCallback = useRef(false);

  const finishSignIn = () => {
    const next = sessionStorage.getItem("vk_next");
    sessionStorage.removeItem("vk_next");
    void navigate({
      to: next && next.startsWith("/") && !next.startsWith("//") ? next : "/library",
      replace: true,
    });
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get("error");
    const tokenHash = params.get("token_hash");
    const type = params.get("type");

    if (errorParam && !handledCallback.current) {
      handledCallback.current = true;
      window.history.replaceState({}, "", "/auth");
      toast.error(errorParam);
    } else if (tokenHash && type === "magiclink" && !handledCallback.current) {
      handledCallback.current = true;
      setBusy(true);
      window.history.replaceState({}, "", "/auth");
      supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: "magiclink" })
        .then(({ error }) => {
          if (error) {
            toast.error(error.message || "Sign-in didn't complete. Please try again.");
            setBusy(false);
          } else {
            finishSignIn();
          }
        });
    } else {
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          finishSignIn();
        }
      });
    }

    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN") finishSignIn();
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const signInWithGoogle = () => {
    setBusy(true);
    window.location.assign("/api/auth/oauth/google");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border/70 bg-card p-8 text-center shadow-sm">
        <Link to="/" className="inline-flex items-center justify-center">
          <BrandLogo size="md" />
        </Link>
        <h1 className="mt-6 font-serif text-3xl font-semibold text-foreground">Welcome back</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to buy ebooks and read your library.
        </p>
        <div className="mt-8 space-y-3">
          <Button
            type="button"
            disabled={busy}
            onClick={signInWithGoogle}
            className="h-12 w-full rounded-full border border-[#747775] bg-[#FFFFFF] text-[14px] font-medium text-[#1F1F1F] hover:bg-[#F2F2F2]"
          >
            {GOOGLE_SVG}
            <span className="ml-2.5">{busy ? "Signing in..." : "Continue with Google"}</span>
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">No passwords needed.</p>
      </div>
    </main>
  );
}
