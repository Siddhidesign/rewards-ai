import type { Offer } from "@/lib/types";

interface SerpShoppingResult {
  title?: string;
  source?: string;
  extracted_price?: number;
  extracted_old_price?: number;
  product_link?: string;
  link?: string;
  thumbnail?: string;
}

/**
 * Google Shopping offers through SerpApi. Responses are cached for 6 hours by
 * Next's data cache, so repeat searches do not use the free monthly quota.
 */
export async function liveOffers(query: string, apiKey: string): Promise<{ offers: Offer[]; fetchedAt: Date }> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", query);
  url.searchParams.set("gl", "us");
  url.searchParams.set("hl", "en");
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url, { next: { revalidate: 60 * 60 * 6 } });
  if (!res.ok) throw new Error(`Price lookup failed (${res.status})`);
  const data = (await res.json()) as {
    shopping_results?: SerpShoppingResult[];
    search_metadata?: { created_at?: string };
  };
  // Cached answers keep their original time, so "fetched" is honest about age.
  const created = data.search_metadata?.created_at ? new Date(data.search_metadata.created_at.replace(" UTC", "Z").replace(" ", "T")) : new Date();
  const fetchedAt = Number.isNaN(created.getTime()) ? new Date() : created;

  const offers: Offer[] = [];
  const seen = new Set<string>();
  for (const r of data.shopping_results ?? []) {
    if (!r.source || typeof r.extracted_price !== "number") continue;
    const key = r.source.toLowerCase();
    if (seen.has(key)) continue; // keep the first (most relevant) offer per store
    seen.add(key);
    offers.push({
      title: r.title ?? query,
      storeName: r.source,
      price: r.extracted_price,
      listPrice: typeof r.extracted_old_price === "number" && r.extracted_old_price > r.extracted_price ? r.extracted_old_price : undefined,
      url: r.product_link ?? r.link ?? "",
      image: r.thumbnail,
    });
    if (offers.length >= 12) break;
  }
  return { offers, fetchedAt };
}
