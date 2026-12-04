import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Minus, Moon, Plus, Sun, X } from "lucide-react";
import { getReaderData } from "@/lib/reader.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/read/$slug")({
  head: () => ({ meta: seo({ title: "Reading — vikiora Publications", description: "Ebook reader", noindex: true }) }),
  component: Reader,
});

const localKey = (slug: string) => `vk_progress_${slug}`;

function Reader() {
  const { slug } = Route.useParams();
  const fetchReader = useServerFn(getReaderData);
  const q = useQuery({
    queryKey: ["reader", slug],
    queryFn: () => fetchReader({ data: { slug } }),
    staleTime: Infinity,
    retry: false,
  });
  const [localPage] = useState<number | null>(() => {
    const v = Number(localStorage.getItem(localKey(slug)));
    return Number.isFinite(v) && v > 0 ? v : null;
  });

  if (q.isLoading) return <div className="flex min-h-screen items-center justify-center bg-reader-bg text-muted-foreground">Opening book…</div>;
  if (q.error || !q.data) {
    const notOwned = q.error instanceof Error && q.error.message.includes("NOT_PURCHASED");
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-semibold">{notOwned ? "You don't own this book yet" : "This book couldn't be opened"}</h1>
        <Button asChild className="h-11 rounded-full"><Link to="/book/$slug" params={{ slug }}>Go to book page</Link></Button>
      </div>
    );
  }
  return <ReaderView data={q.data} initialSaved={q.data.savedPage ?? localPage} onExpired={() => void q.refetch()} />;
}

function ReaderView({ data, initialSaved, onExpired }: { data: NonNullable<Awaited<ReturnType<typeof getReaderData>>>; initialSaved: number | null; onExpired: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [dark, setDark] = useState(() => localStorage.getItem("vk_reader_dark") === "1");
  const [current, setCurrent] = useState(0);
  const [note, setNote] = useState(initialSaved && initialSaved >= 1 && initialSaved <= data.pageCount ? initialSaved : null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ratio = data.pageHeight / data.pageWidth;

  useEffect(() => { localStorage.setItem("vk_reader_dark", dark ? "1" : "0"); }, [dark]);

  // Block copy/print/save shortcuts and context menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["p", "s", "c", "a", "u"].includes(k)) e.preventDefault();
      if (k === "printscreen") e.preventDefault();
    };
    const onCtx = (e: Event) => e.preventDefault();
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("contextmenu", onCtx);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("contextmenu", onCtx);
    };
  }, []);

  const save = useCallback((page: number) => {
    localStorage.setItem(localKey(data.slug), String(page));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      await supabase.from("reading_progress").upsert({ user_id: u.user.id, book_id: data.bookId, page, updated_at: new Date().toISOString() });
    }, 1200);
  }, [data.slug, data.bookId]);

  // Track the most visible page.
  useEffect(() => {
    const visible = new Map<number, number>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) visible.set(Number((e.target as HTMLElement).dataset["page"]), e.intersectionRatio);
      let best = 0, bestRatio = -1;
      visible.forEach((r, p) => { if (r > bestRatio) { best = p; bestRatio = r; } });
      setCurrent(best);
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    pageRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [data.pages.length, zoom]);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (note === null) save(current);
  }, [current, note, save]);

  const goTo = (p: number) => {
    pageRefs.current[p]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const watermark = useMemo(() => {
    const text = data.email || "vikiora";
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'><text x='20' y='110' transform='rotate(-25 160 100)' font-family='sans-serif' font-size='16' fill='rgba(120,120,120,0.16)'>${text.replace(/[<>&'"]/g, "")}</text></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }, [data.email]);

  return (
    <div data-reader className={`min-h-screen select-none bg-reader-bg ${dark ? "dark" : ""}`} style={{ WebkitTouchCallout: "none" }}>
      <div className="sticky top-0 z-30 border-b bg-background/95 text-foreground backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2">
          <Button asChild variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Back to library">
            <Link to="/library"><ArrowLeft className="size-5" /></Link>
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-sm font-semibold">{data.title}</p>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {current === 0 ? "Cover" : `Page ${current} of ${data.pageCount}`}
            </p>
          </div>
          <Button variant="ghost" size="icon" className="size-11" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}><Minus className="size-5" /></Button>
          <span className="w-10 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button variant="ghost" size="icon" className="size-11" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))}><Plus className="size-5" /></Button>
          <Button variant="ghost" size="icon" className="size-11" aria-label={dark ? "Light mode" : "Dark mode"} onClick={() => setDark((d) => !d)}>
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </div>
        {note !== null && (
          <div className="border-t bg-secondary text-secondary-foreground">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-3 py-2">
              <p className="min-w-0 flex-1 text-sm">You left off on page {note}. Continue?</p>
              <Button size="sm" className="h-10 rounded-full px-4" onClick={() => { const p = note; setNote(null); goTo(p); }}>Continue</Button>
              <Button size="sm" variant="outline" className="h-10 rounded-full px-4" onClick={() => { setNote(null); goTo(0); save(0); }}>Start from beginning</Button>
              <Button size="icon" variant="ghost" className="size-10" aria-label="Dismiss" onClick={() => setNote(null)}><X className="size-4" /></Button>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto overscroll-x-contain" style={{ touchAction: "pan-x pan-y pinch-zoom" }}>
        <div className="mx-auto space-y-4 px-2 py-4 sm:px-4" style={{ width: `min(${zoom * 100}%, ${Math.round(zoom * 820)}px)`, minWidth: zoom > 1 ? `${zoom * 100}%` : undefined }}>
          {data.pages.map((src, i) => (
            <div key={i} data-page={i} ref={(el) => { pageRefs.current[i] = el; }} className="scroll-mt-28">
              <div className="relative overflow-hidden rounded bg-card shadow-book" style={{ aspectRatio: `1 / ${ratio}` }}>
                <img
                  src={src}
                  alt={i === 0 ? "Cover" : `Page ${i}`}
                  loading={i < 3 ? "eager" : "lazy"}
                  draggable={false}
                  onError={onExpired}
                  className="pointer-events-none absolute inset-0 size-full object-contain"
                  style={dark && i > 0 ? { filter: "invert(0.9) hue-rotate(180deg)" } : undefined}
                />
                <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: watermark }} />
              </div>
              {i > 0 && <p className="mt-1 text-center text-xs text-muted-foreground">{i}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
