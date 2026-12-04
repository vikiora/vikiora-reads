// Browser-only: turns the uploaded PDF and cover into page images (page 0 = cover).
// Import dynamically from event handlers only.
import { supabase } from "@/integrations/supabase/client";

const TARGET_WIDTH = 1400;

async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}

function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode page"))), "image/webp", 0.85),
  );
}

async function upload(path: string, blob: Blob, contentType: string) {
  const { error } = await supabase.storage.from("book-pages").upload(path, blob, { upsert: true, contentType });
  if (error) throw error;
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Cover image could not be read"));
    img.src = URL.createObjectURL(file);
  });
}

/** Fits the cover into the PDF page proportions: contained, with a soft blurred fill behind. */
export async function renderCoverPage(bookId: string, cover: Blob, pageW: number, pageH: number) {
  const img = await loadImage(cover);
  const canvas = document.createElement("canvas");
  canvas.width = pageW;
  canvas.height = pageH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  // background fill (cover scaled to fill, blurred)
  const fill = Math.max(pageW / img.width, pageH / img.height);
  ctx.filter = "blur(30px) brightness(0.9)";
  ctx.drawImage(img, (pageW - img.width * fill) / 2, (pageH - img.height * fill) / 2, img.width * fill, img.height * fill);
  ctx.filter = "none";
  const fit = Math.min(pageW / img.width, pageH / img.height);
  ctx.drawImage(img, (pageW - img.width * fit) / 2, (pageH - img.height * fit) / 2, img.width * fit, img.height * fit);
  await upload(`${bookId}/0.webp`, await canvasToWebp(canvas), "image/webp");
}

export async function processPdf(
  bookId: string,
  pdf: File,
  onProgress: (done: number, total: number) => void,
): Promise<{ pageCount: number; width: number; height: number }> {
  const pdfjs = await loadPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await pdf.arrayBuffer()) }).promise;
  const total = doc.numPages;
  let width = TARGET_WIDTH, height = Math.round(TARGET_WIDTH * 1.414);
  for (let n = 1; n <= total; n++) {
    const page = await doc.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: TARGET_WIDTH / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    if (n === 1) { width = canvas.width; height = canvas.height; }
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    await upload(`${bookId}/${n}.webp`, await canvasToWebp(canvas), "image/webp");
    page.cleanup();
    onProgress(n, total);
  }
  await doc.cleanup();
  // remove leftover pages from an older, longer upload
  const { data: existing } = await supabase.storage.from("book-pages").list(bookId, { limit: 2000 });
  const stale = (existing ?? [])
    .map((o) => o.name)
    .filter((name) => { const k = Number(name.replace(".webp", "")); return Number.isFinite(k) && k > total; })
    .map((name) => `${bookId}/${name}`);
  if (stale.length) await supabase.storage.from("book-pages").remove(stale);
  return { pageCount: total, width, height };
}
