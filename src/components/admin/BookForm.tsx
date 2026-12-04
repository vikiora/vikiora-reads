import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ensureCategory, ensureSubcategory, ensureTags, uniqueBookSlug } from "@/lib/taxonomy";
import { slugify } from "@/lib/slug";

const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];

type FormState = {
  title: string; description: string; category: string; subcategory: string; tags: string[];
  inr_price: string; inr_original: string; usd_price: string; usd_original: string; free_pages: string;
  meta_title: string; meta_description: string; keywords: string;
};
const empty: FormState = {
  title: "", description: "", category: "", subcategory: "", tags: [],
  inr_price: "", inr_original: "", usd_price: "", usd_original: "", free_pages: "5",
  meta_title: "", meta_description: "", keywords: "",
};

export function BookForm({ bookId }: { bookId?: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [f, setF] = useState<FormState>(empty);
  const [seoTouched, setSeoTouched] = useState({ meta_title: false, meta_description: false, keywords: false });
  const [pdf, setPdf] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const taxonomy = useQuery({
    queryKey: ["taxonomy"],
    queryFn: async () => {
      const [c, s, t] = await Promise.all([
        supabase.from("categories").select("id, name").order("name"),
        supabase.from("subcategories").select("id, name, category_id").order("name"),
        supabase.from("tags").select("id, name").order("name"),
      ]);
      return { categories: c.data ?? [], subcategories: s.data ?? [], tags: t.data ?? [] };
    },
  });

  const existing = useQuery({
    queryKey: ["admin-book", bookId],
    enabled: !!bookId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("books")
        .select("*, category:categories(name), subcategory:subcategories(name), book_tags(tag:tags(name))")
        .eq("id", bookId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const b = existing.data;
    if (!b) return;
    setF({
      title: b.title, description: b.description,
      category: b.category?.name ?? "", subcategory: b.subcategory?.name ?? "",
      tags: b.book_tags.map((t) => t.tag?.name).filter((n): n is string => !!n),
      inr_price: String(b.inr_price), inr_original: String(b.inr_original),
      usd_price: String(b.usd_price), usd_original: String(b.usd_original),
      free_pages: String(b.free_pages),
      meta_title: b.meta_title, meta_description: b.meta_description, keywords: b.keywords,
    });
    setSeoTouched({ meta_title: true, meta_description: true, keywords: true });
    if (b.cover_url) {
      supabase.storage.from("covers").createSignedUrl(b.cover_url, 3600).then(({ data }) => {
        if (data) setCoverPreview((p) => p ?? data.signedUrl);
      });
    }
  }, [existing.data]);

  // Auto-fill SEO fields until the admin edits them.
  useEffect(() => {
    setF((s) => ({
      ...s,
      meta_title: seoTouched.meta_title ? s.meta_title : s.title.slice(0, 60),
      meta_description: seoTouched.meta_description ? s.meta_description : s.description.replace(/\s+/g, " ").trim().slice(0, 155),
      keywords: seoTouched.keywords ? s.keywords : [...s.tags, s.category, s.subcategory].filter(Boolean).join(", "),
    }));
  }, [f.title, f.description, f.tags, f.category, f.subcategory, seoTouched]);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setSeo = (k: "meta_title" | "meta_description" | "keywords") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSeoTouched((t) => ({ ...t, [k]: true }));
    setF((s) => ({ ...s, [k]: e.target.value }));
  };

  const subOptions = useMemo(() => {
    const cat = taxonomy.data?.categories.find((c) => slugify(c.name) === slugify(f.category));
    return cat ? taxonomy.data?.subcategories.filter((s) => s.category_id === cat.id) ?? [] : [];
  }, [taxonomy.data, f.category]);

  const tagSuggestions = useMemo(() => {
    const q = slugify(tagInput);
    if (!tagInput.trim()) return [];
    const have = new Set(f.tags.map(slugify));
    return (taxonomy.data?.tags ?? []).filter((t) => slugify(t.name).includes(q) && !have.has(slugify(t.name))).slice(0, 6);
  }, [tagInput, taxonomy.data, f.tags]);

  const addTag = (name: string) => {
    const n = name.trim().replace(/,$/, "");
    if (!n) return;
    const match = taxonomy.data?.tags.find((t) => slugify(t.name) === slugify(n));
    const finalName = match?.name ?? n;
    setF((s) => (s.tags.some((t) => slugify(t) === slugify(finalName)) ? s : { ...s, tags: [...s.tags, finalName] }));
    setTagInput("");
  };

  const onPdf = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Please choose a PDF file.");
      return;
    }
    setPdf(file);
  };
  const onCover = (file: File | undefined) => {
    if (!file) return;
    if (!COVER_TYPES.includes(file.type)) {
      toast.error("Cover must be a JPG, PNG or WebP image.");
      return;
    }
    setCover(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const num = (v: string) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

  const save = async (publish: boolean | null) => {
    if (!f.title.trim()) { toast.error("Title is required."); return; }
    const b = existing.data;
    const willHavePages = !!pdf || (b?.page_count ?? 0) > 0;
    const willHaveCover = !!cover || !!b?.cover_url;
    if (publish && (!willHavePages || !willHaveCover)) { toast.error("Add both a PDF and a cover before publishing."); return; }
    if (publish && (num(f.inr_price) <= 0 || num(f.usd_price) <= 0)) { toast.error("Set the India and US selling prices before publishing."); return; }
    try {
      setBusy("Saving details…");
      const categoryId = await ensureCategory(f.category);
      const subcategoryId = await ensureSubcategory(categoryId, f.subcategory);
      const tagIds = await ensureTags(f.tags);
      const slug = b && b.slug && slugify(b.title) === slugify(f.title) ? b.slug : await uniqueBookSlug(f.title, bookId);
      const status = publish === null ? (b?.status ?? "draft") : publish ? "published" : "draft";
      const row = {
        title: f.title.trim(), slug, description: f.description,
        category_id: categoryId, subcategory_id: subcategoryId,
        inr_price: num(f.inr_price), inr_original: num(f.inr_original) || num(f.inr_price),
        usd_price: num(f.usd_price), usd_original: num(f.usd_original) || num(f.usd_price),
        free_pages: Math.floor(num(f.free_pages)),
        meta_title: f.meta_title, meta_description: f.meta_description, keywords: f.keywords,
        status,
        ...(publish && !b?.published_at ? { published_at: new Date().toISOString() } : {}),
      };
      let id = bookId;
      if (id) {
        const { error } = await supabase.from("books").update(row).eq("id", id);
        if (error) throw error;
      } else {
        // create as draft first; publish after files are processed
        const { data, error } = await supabase.from("books").insert({ ...row, status: "draft" }).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      await supabase.from("book_tags").delete().eq("book_id", id);
      if (tagIds.length) {
        const { error } = await supabase.from("book_tags").insert(tagIds.map((tag_id) => ({ book_id: id!, tag_id })));
        if (error) throw error;
      }

      const media = await import("@/lib/book-media");
      let pageW = b?.page_width ?? 0, pageH = b?.page_height ?? 0;
      const update: { page_count?: number; page_width?: number; page_height?: number; pdf_path?: string; cover_url?: string } = {};
      if (cover) {
        setBusy("Uploading cover…");
        const ext = cover.type === "image/png" ? "png" : cover.type === "image/webp" ? "webp" : "jpg";
        const path = `${id}/cover-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from("covers").upload(path, cover, { contentType: cover.type, upsert: true });
        if (error) throw error;
        update.cover_url = path;
      }
      if (pdf) {
        setBusy("Uploading PDF…");
        const path = `${id}/source.pdf`;
        const { error } = await supabase.storage.from("book-files").upload(path, pdf, { contentType: "application/pdf", upsert: true });
        if (error) throw error;
        update.pdf_path = path;
        setBusy("Preparing pages…");
        setProgress(0);
        const r = await media.processPdf(id!, pdf, (d, t) => { setProgress(Math.round((d / t) * 100)); setBusy(`Preparing page ${d} of ${t}…`); });
        pageW = r.width; pageH = r.height;
        Object.assign(update, { page_count: r.pageCount, page_width: r.width, page_height: r.height });
      }
      if ((cover || pdf) && pageW && pageH) {
        const coverBlob = cover ?? (b?.cover_url ? (await supabase.storage.from("covers").download(b.cover_url)).data : null);
        if (coverBlob) {
          setBusy("Fitting cover as page 0…");
          await media.renderCoverPage(id!, coverBlob, pageW, pageH);
        }
      }
      const finalUpdate = { ...update, ...(publish && !bookId ? { status: "published", published_at: new Date().toISOString() } : {}) };
      if (Object.keys(finalUpdate).length) {
        const { error } = await supabase.from("books").update(finalUpdate).eq("id", id!);
        if (error) throw error;
      }
      toast.success(publish ? "Book published." : publish === false ? "Saved as draft." : "Saved.");
      await queryClient.invalidateQueries();
      setPdf(null); setCover(null);
      if (!bookId) navigate({ to: "/admin/books/$id", params: { id: id! } });
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Could not save the book.");
    } finally {
      setBusy(null);
      setProgress(0);
    }
  };

  if (bookId && existing.isLoading) return <p className="text-muted-foreground">Loading…</p>;
  const b = existing.data;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{bookId ? "Edit book" : "New book"}</h1>
        {b?.status === "published" && (
          <Link to="/book/$slug" params={{ slug: b.slug }} className="text-sm text-primary underline">View in store</Link>
        )}
      </div>

      <section className="mt-6 grid gap-6 rounded-xl border bg-card p-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="pdf">Book PDF</Label>
          <Input id="pdf" type="file" accept="application/pdf,.pdf" className="mt-2 h-12" onChange={(e) => onPdf(e.target.files?.[0])} />
          <p className="mt-2 text-xs text-muted-foreground">
            {pdf ? `${pdf.name} (${(pdf.size / 1048576).toFixed(1)} MB)` : b?.page_count ? `Current: ${b.page_count} pages` : "PDF only."}
          </p>
        </div>
        <div>
          <Label htmlFor="cover">Cover image</Label>
          <Input id="cover" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 h-12" onChange={(e) => onCover(e.target.files?.[0])} />
          <p className="mt-2 text-xs text-muted-foreground">JPG, PNG or WebP. Fitted to the page shape as page 0.</p>
          {coverPreview && (
            <div className="mt-3 w-32 overflow-hidden rounded bg-secondary shadow-book" style={b?.page_width && b.page_height ? { aspectRatio: `${b.page_width} / ${b.page_height}` } : { aspectRatio: "2 / 3" }}>
              <img src={coverPreview} alt="Cover preview" className="size-full object-contain" />
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 space-y-4 rounded-xl border bg-card p-5">
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={f.title} onChange={set("title")} className="mt-2 h-11" />
          {f.title && <p className="mt-1 text-xs text-muted-foreground">URL: /book/{b?.slug && slugify(b.title) === slugify(f.title) ? b.slug : slugify(f.title)}</p>}
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" value={f.description} onChange={set("description")} rows={6} className="mt-2" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="category">Category</Label>
            <Input id="category" list="category-list" value={f.category} onChange={set("category")} className="mt-2 h-11" placeholder="Type or pick" />
            <datalist id="category-list">{taxonomy.data?.categories.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          </div>
          <div>
            <Label htmlFor="subcategory">Subcategory</Label>
            <Input id="subcategory" list="sub-list" value={f.subcategory} onChange={set("subcategory")} className="mt-2 h-11" placeholder="Type or pick" disabled={!f.category.trim()} />
            <datalist id="sub-list">{subOptions.map((s) => <option key={s.id} value={s.name} />)}</datalist>
          </div>
        </div>
        <div>
          <Label htmlFor="tags">Tags</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {f.tags.map((t) => (
              <span key={t} className="inline-flex h-9 items-center gap-1 rounded-full bg-secondary pl-3 pr-1 text-sm">
                {t}
                <button type="button" aria-label={`Remove ${t}`} className="inline-flex size-7 items-center justify-center rounded-full hover:bg-muted"
                  onClick={() => setF((s) => ({ ...s, tags: s.tags.filter((x) => x !== t) }))}><X className="size-3.5" /></button>
              </span>
            ))}
          </div>
          <div className="relative mt-2">
            <Input id="tags" value={tagInput} onChange={(e) => setTagInput(e.target.value)} className="h-11" placeholder="Type a tag and press Enter"
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagSuggestions[0] && slugify(tagSuggestions[0].name).startsWith(slugify(tagInput)) && slugify(tagSuggestions[0].name) === slugify(tagInput) ? tagSuggestions[0].name : tagInput); } }} />
            {tagSuggestions.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border bg-popover shadow-md">
                <li className="px-3 pt-2 text-xs text-muted-foreground">Existing tags</li>
                {tagSuggestions.map((t) => (
                  <li key={t.id}><button type="button" className="h-11 w-full px-3 text-left text-sm hover:bg-secondary" onClick={() => addTag(t.name)}>{t.name}</button></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Prices</h2>
        <p className="text-xs text-muted-foreground">Tax is added at checkout by the payment provider.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="inr_price">India selling price (INR)</Label><Input id="inr_price" inputMode="decimal" type="number" min="0" step="0.01" value={f.inr_price} onChange={set("inr_price")} className="mt-2 h-11" /></div>
          <div><Label htmlFor="inr_original">India original price (INR)</Label><Input id="inr_original" inputMode="decimal" type="number" min="0" step="0.01" value={f.inr_original} onChange={set("inr_original")} className="mt-2 h-11" /></div>
          <div><Label htmlFor="usd_price">US selling price (USD)</Label><Input id="usd_price" inputMode="decimal" type="number" min="0" step="0.01" value={f.usd_price} onChange={set("usd_price")} className="mt-2 h-11" /></div>
          <div><Label htmlFor="usd_original">US original price (USD)</Label><Input id="usd_original" inputMode="decimal" type="number" min="0" step="0.01" value={f.usd_original} onChange={set("usd_original")} className="mt-2 h-11" /></div>
          <div><Label htmlFor="free_pages">Free preview pages</Label><Input id="free_pages" type="number" min="0" step="1" value={f.free_pages} onChange={set("free_pages")} className="mt-2 h-11" /></div>
        </div>
      </section>

      <section className="mt-6 space-y-4 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Search engine details</h2>
        <div><Label htmlFor="meta_title">Meta title</Label><Input id="meta_title" value={f.meta_title} onChange={setSeo("meta_title")} className="mt-2 h-11" /><p className="mt-1 text-xs text-muted-foreground">{f.meta_title.length}/60</p></div>
        <div><Label htmlFor="meta_description">Meta description</Label><Textarea id="meta_description" value={f.meta_description} onChange={setSeo("meta_description")} rows={3} className="mt-2" /><p className="mt-1 text-xs text-muted-foreground">{f.meta_description.length}/155</p></div>
        <div><Label htmlFor="keywords">Keywords</Label><Input id="keywords" value={f.keywords} onChange={setSeo("keywords")} className="mt-2 h-11" /></div>
      </section>

      {busy && (
        <div className="mt-6 rounded-xl border bg-secondary p-4" role="status">
          <p className="text-sm">{busy}</p>
          {progress > 0 && <Progress value={progress} className="mt-2" />}
        </div>
      )}

      <div className="sticky bottom-0 mt-6 flex flex-col gap-3 border-t bg-background py-4 sm:flex-row sm:justify-end">
        {b?.status === "published" ? (
          <>
            <Button variant="outline" className="h-12 rounded-full" disabled={!!busy} onClick={() => save(false)}>Unpublish</Button>
            <Button className="h-12 rounded-full" disabled={!!busy} onClick={() => save(null)}>Save changes</Button>
          </>
        ) : (
          <>
            <Button variant="outline" className="h-12 rounded-full" disabled={!!busy} onClick={() => save(false)}>Save as draft</Button>
            <Button className="h-12 rounded-full" disabled={!!busy} onClick={() => save(true)}>Publish</Button>
          </>
        )}
      </div>
    </div>
  );
}
