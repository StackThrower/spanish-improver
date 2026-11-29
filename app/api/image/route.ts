import { isAuthenticated } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * Pictures for a flashcard, looked up by an English word: the lead image of the matching
 * Wikipedia article first, then photos from Wikimedia Commons. No API key needed, and the
 * thumbnail URLs are stable, so the browser can keep them with the card.
 */

// Wikimedia asks automated clients to identify themselves.
const HEADERS = { "User-Agent": "LanguageTutor/1.0 (flashcard pictures)" };
const WIDTH = 480;
const BITMAP = /^image\/(jpeg|png|webp|gif)$/;

type WikiPage = { index?: number; thumbnail?: { source: string }; imageinfo?: { thumburl?: string; mime?: string }[] };

async function wiki(params: Record<string, string>, host: string): Promise<WikiPage[]> {
  const url = new URL(`https://${host}/w/api.php`);
  url.search = new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params }).toString();
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(6000) });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  const pages: WikiPage[] = data?.query?.pages ?? [];
  return [...pages].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
}

async function wikipediaLead(q: string): Promise<string[]> {
  const pages = await wiki(
    { titles: q, redirects: "1", prop: "pageimages", piprop: "thumbnail", pithumbsize: String(WIDTH) },
    "en.wikipedia.org",
  );
  return pages.flatMap((p) => (p.thumbnail?.source ? [p.thumbnail.source] : []));
}

async function commonsPhotos(q: string): Promise<string[]> {
  const pages = await wiki(
    {
      generator: "search",
      gsrsearch: `${q} filetype:bitmap`,
      gsrnamespace: "6",
      gsrlimit: "8",
      prop: "imageinfo",
      iiprop: "url|mime",
      iiurlwidth: String(WIDTH),
    },
    "commons.wikimedia.org",
  );
  return pages.flatMap((p) => {
    const info = p.imageinfo?.[0];
    return info?.thumburl && BITMAP.test(info.mime ?? "") ? [info.thumburl] : [];
  });
}

export async function GET(req: Request) {
  if (!(await isAuthenticated(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (!q || q.length > 80) {
    return Response.json({ error: "Invalid query" }, { status: 400 });
  }

  const results = await Promise.allSettled([wikipediaLead(q), commonsPhotos(q)]);
  const images = [...new Set(results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])))].slice(0, 8);
  if (results.every((r) => r.status === "rejected")) {
    return Response.json({ error: "Picture search is unavailable" }, { status: 502 });
  }
  return Response.json({ images }, { headers: { "Cache-Control": "private, max-age=86400" } });
}
