import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { StoreShell } from "@/components/StoreShell";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    if (!data) throw redirect({ to: "/" });
  },
  head: () => ({ meta: seo({ title: "Admin — vikiora Publications", description: "Store admin", noindex: true }) }),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "Books" },
  { to: "/admin/taxonomy", label: "Categories & tags" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/settings", label: "Pricing settings" },
] as const;

function AdminLayout() {
  return (
    <StoreShell>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <nav className="-mx-4 mb-6 flex gap-2 overflow-x-auto border-b px-4 pb-3">
          {tabs.map((t) => (
            <Link key={t.to} to={t.to} activeOptions={{ exact: t.to === "/admin" }}
              className="inline-flex h-11 shrink-0 items-center rounded-full px-4 text-sm hover:bg-secondary"
              activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary" }}>
              {t.label}
            </Link>
          ))}
        </nav>
        <Outlet />
      </div>
    </StoreShell>
  );
}
