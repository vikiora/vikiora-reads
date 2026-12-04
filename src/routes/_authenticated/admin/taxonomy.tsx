import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { slugify } from "@/lib/slug";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/taxonomy")({ head: () => ({ meta: seo({ title: "Categories and tags — vikiora Publications", description: "Manage ebook categories, subcategories and tags.", noindex: true }) }), component: TaxonomyPage });

type Kind = "categories" | "subcategories" | "tags";
type Item = { id: string; name: string; slug: string; category_id?: string; label: string };

function TaxonomyPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["taxonomy-admin"],
    queryFn: async () => {
      const [c, s, t] = await Promise.all([
        supabase.from("categories").select("id, name, slug").order("name"),
        supabase.from("subcategories").select("id, name, slug, category_id").order("name"),
        supabase.from("tags").select("id, name, slug").order("name"),
      ]);
      const cats = c.data ?? [];
      const catName = new Map(cats.map((x) => [x.id, x.name]));
      return {
        categories: cats.map((x) => ({ ...x, label: x.name })),
        subcategories: (s.data ?? []).map((x) => ({ ...x, label: `${catName.get(x.category_id) ?? "?"} › ${x.name}` })),
        tags: (t.data ?? []).map((x) => ({ ...x, label: x.name })),
      } as Record<Kind, Item[]>;
    },
  });
  const refresh = () => qc.invalidateQueries();

  return (
    <div>
      <h1 className="text-2xl font-semibold">Categories & tags</h1>
      <p className="mt-1 text-sm text-muted-foreground">Rename items, or merge duplicates into one.</p>
      <Tabs defaultValue="categories" className="mt-6">
        <TabsList className="h-11">
          <TabsTrigger value="categories" className="h-9">Categories</TabsTrigger>
          <TabsTrigger value="subcategories" className="h-9">Subcategories</TabsTrigger>
          <TabsTrigger value="tags" className="h-9">Tags</TabsTrigger>
        </TabsList>
        {(["categories", "subcategories", "tags"] as Kind[]).map((k) => (
          <TabsContent key={k} value={k}>
            <Manager kind={k} items={data?.[k] ?? []} onChange={refresh} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

async function mergeItems(kind: Kind, from: Item, into: Item) {
  if (kind === "tags") {
    const { data: links } = await supabase.from("book_tags").select("book_id").eq("tag_id", from.id);
    if (links?.length) {
      const { error } = await supabase.from("book_tags").upsert(links.map((l) => ({ book_id: l.book_id, tag_id: into.id })), { ignoreDuplicates: true });
      if (error) throw error;
    }
    const { error } = await supabase.from("tags").delete().eq("id", from.id);
    if (error) throw error;
    return;
  }
  if (kind === "subcategories") {
    const { error } = await supabase.from("books").update({ subcategory_id: into.id, category_id: into.category_id! }).eq("subcategory_id", from.id);
    if (error) throw error;
    const { error: e2 } = await supabase.from("subcategories").delete().eq("id", from.id);
    if (e2) throw e2;
    return;
  }
  // categories
  const { error } = await supabase.from("books").update({ category_id: into.id }).eq("category_id", from.id);
  if (error) throw error;
  const [{ data: fromSubs }, { data: intoSubs }] = await Promise.all([
    supabase.from("subcategories").select("id, slug").eq("category_id", from.id),
    supabase.from("subcategories").select("id, slug").eq("category_id", into.id),
  ]);
  for (const s of fromSubs ?? []) {
    const twin = intoSubs?.find((x) => x.slug === s.slug);
    if (twin) {
      await supabase.from("books").update({ subcategory_id: twin.id }).eq("subcategory_id", s.id);
      await supabase.from("subcategories").delete().eq("id", s.id);
    } else {
      await supabase.from("subcategories").update({ category_id: into.id }).eq("id", s.id);
    }
  }
  const { error: e3 } = await supabase.from("categories").delete().eq("id", from.id);
  if (e3) throw e3;
}

function Manager({ kind, items, onChange }: { kind: Kind; items: Item[]; onChange: () => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [into, setInto] = useState("");
  const [busy, setBusy] = useState(false);

  const rename = async (item: Item) => {
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    const { error } = await supabase.from(kind).update({ name: n, slug: slugify(n) }).eq("id", item.id);
    setBusy(false);
    if (error) { toast.error(error.code === "23505" ? "That name already exists. Merge them instead." : error.message); return; }
    toast.success("Renamed.");
    setEditing(null);
    onChange();
  };

  const merge = async () => {
    const a = items.find((i) => i.id === from), b = items.find((i) => i.id === into);
    if (!a || !b || a.id === b.id) { toast.error("Pick two different items."); return; }
    if (!confirm(`Merge “${a.label}” into “${b.label}”? “${a.label}” will be removed.`)) return;
    setBusy(true);
    try { await mergeItems(kind, a, b); toast.success("Merged."); setFrom(""); setInto(""); onChange(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Merge failed."); }
    finally { setBusy(false); }
  };

  return (
    <div className="mt-4 space-y-6">
      <div className="rounded-xl border bg-card p-4">
        <h2 className="font-semibold">Merge</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger className="h-11"><SelectValue placeholder="Merge this…" /></SelectTrigger>
            <SelectContent>{items.map((i) => <SelectItem key={i.id} value={i.id}>{i.label}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={into} onValueChange={setInto}>
            <SelectTrigger className="h-11"><SelectValue placeholder="…into this" /></SelectTrigger>
            <SelectContent>{items.map((i) => <SelectItem key={i.id} value={i.id}>{i.label}</SelectItem>)}</SelectContent>
          </Select>
          <Button className="h-11 rounded-full" disabled={busy || !from || !into} onClick={merge}>Merge</Button>
        </div>
      </div>
      <ul className="divide-y rounded-xl border bg-card">
        {items.length === 0 && <li className="p-6 text-center text-muted-foreground">Nothing here yet. They're created when you add books.</li>}
        {items.map((i) => (
          <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
            {editing === i.id ? (
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-11" onKeyDown={(e) => e.key === "Enter" && rename(i)} />
            ) : (
              <span className="truncate">{i.label}</span>
            )}
            {editing === i.id ? (
              <div className="flex gap-2">
                <Button className="h-11" disabled={busy} onClick={() => rename(i)}>Save</Button>
                <Button variant="ghost" className="h-11" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            ) : (
              <Button variant="outline" className="h-11" onClick={() => { setEditing(i.id); setName(i.name); }}>Rename</Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
