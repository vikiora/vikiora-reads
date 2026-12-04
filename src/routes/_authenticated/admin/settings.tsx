import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { roundFriendly } from "@/lib/pricing";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/settings")({ head: () => ({ meta: seo({ title: "Pricing settings — vikiora Publications", description: "Manage ebook price rounding and country adjustments.", noindex: true }) }), component: SettingsPage });

function SettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["pricing-settings"],
    queryFn: async () => {
      const [s, m] = await Promise.all([
        supabase.from("store_settings").select("price_ending").eq("id", 1).single(),
        supabase.from("country_multipliers").select("country_code, percent").order("country_code"),
      ]);
      return { ending: Number(s.data?.price_ending ?? 0.99), multipliers: m.data ?? [] };
    },
  });
  const [ending, setEnding] = useState("0.99");
  const [cc, setCc] = useState("");
  const [pct, setPct] = useState("100");
  useEffect(() => { if (data) setEnding(data.ending.toFixed(2)); }, [data]);

  const saveEnding = async () => {
    const v = Number(ending);
    if (!Number.isFinite(v) || v < 0 || v > 0.99) { toast.error("Use a value between 0.00 and 0.99."); return; }
    const { error } = await supabase.from("store_settings").update({ price_ending: v, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) toast.error(error.message); else { toast.success("Rounding rule saved."); qc.invalidateQueries(); }
  };
  const addMult = async () => {
    const code = cc.trim().toUpperCase();
    const p = Number(pct);
    if (!/^[A-Z]{2}$/.test(code)) { toast.error("Use a 2-letter country code, e.g. GB."); return; }
    if (!Number.isFinite(p) || p <= 0 || p > 1000) { toast.error("Enter a percentage like 80 or 120."); return; }
    const { error } = await supabase.from("country_multipliers").upsert({ country_code: code, percent: p });
    if (error) toast.error(error.message); else { setCc(""); setPct("100"); qc.invalidateQueries(); }
  };
  const removeMult = async (code: string) => {
    await supabase.from("country_multipliers").delete().eq("country_code", code);
    qc.invalidateQueries();
  };
  const e = Number(ending);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Pricing settings</h1>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Friendly price ending</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          For visitors outside India, converted prices are rounded up to end in this amount. Currencies without decimals (like JPY) end in 9.
        </p>
        <div className="mt-4 flex items-end gap-3">
          <div className="flex-1"><Label htmlFor="ending">Ending</Label><Input id="ending" type="number" min="0" max="0.99" step="0.01" value={ending} onChange={(ev) => setEnding(ev.target.value)} className="mt-2 h-11" /></div>
          <Button className="h-11 rounded-full" onClick={saveEnding}>Save</Button>
        </div>
        {Number.isFinite(e) && (
          <p className="mt-2 text-xs text-muted-foreground">Example: 13.20 → {roundFriendly(13.2, "EUR", e).toFixed(2)} · 8.05 → {roundFriendly(8.05, "EUR", e).toFixed(2)}</p>
        )}
      </section>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Country multipliers</h2>
        <p className="mt-1 text-sm text-muted-foreground">Optional. Adjust converted prices for a country. Countries not listed use 100%. Not applied to India.</p>
        <div className="mt-4 grid grid-cols-[1fr_1fr_auto] items-end gap-3">
          <div><Label htmlFor="cc">Country code</Label><Input id="cc" value={cc} maxLength={2} onChange={(ev) => setCc(ev.target.value)} className="mt-2 h-11 uppercase" placeholder="GB" /></div>
          <div><Label htmlFor="pct">Percent</Label><Input id="pct" type="number" value={pct} onChange={(ev) => setPct(ev.target.value)} className="mt-2 h-11" /></div>
          <Button className="h-11 rounded-full" onClick={addMult}>Add</Button>
        </div>
        <ul className="mt-4 divide-y">
          {data?.multipliers.map((m) => (
            <li key={m.country_code} className="flex items-center justify-between py-2">
              <span>{m.country_code} — {Number(m.percent)}%</span>
              <Button variant="ghost" size="icon" className="size-11" aria-label={`Remove ${m.country_code}`} onClick={() => removeMult(m.country_code)}><Trash2 className="size-4" /></Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
