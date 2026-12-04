export const SITE_NAME = "vikiora Publications";

export function seo(opts: { title: string; description: string; url?: string; image?: string | null; type?: string; noindex?: boolean; keywords?: string }) {
  const meta: Array<Record<string, string>> = [
    { title: opts.title },
    { name: "description", content: opts.description },
    { property: "og:title", content: opts.title },
    { property: "og:description", content: opts.description },
    { property: "og:type", content: opts.type ?? "website" },
    { property: "og:site_name", content: SITE_NAME },
    { name: "twitter:card", content: opts.image ? "summary_large_image" : "summary" },
    { name: "twitter:title", content: opts.title },
    { name: "twitter:description", content: opts.description },
  ];
  if (opts.url) meta.push({ property: "og:url", content: opts.url });
  if (opts.image) meta.push({ property: "og:image", content: opts.image }, { name: "twitter:image", content: opts.image });
  if (opts.keywords) meta.push({ name: "keywords", content: opts.keywords });
  if (opts.noindex) meta.push({ name: "robots", content: "noindex, nofollow" });
  return meta;
}
