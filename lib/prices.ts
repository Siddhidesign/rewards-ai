import type { RawListing, StoreListing } from "@/lib/match";


/**
 * Raw Google Shopping rows through SerpApi (lib/match.ts decides which to trust). Responses are cached for 6 hours by
 * Next's data cache, so repeat searches do not use the free monthly quota.
 */
export async function liveOffers(query: string, apiKey: string): Promise<{ rows: RawListing[]; fetchedAt: Date }> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", query);
  url.searchParams.set("gl", "us");
  url.searchParams.set("hl", "en");
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url, { next: { revalidate: 60 * 60 * 6 } });
  if (!res.ok) throw new Error(`Price lookup failed (${res.status})`);
  const data = (await res.json()) as {
    shopping_results?: RawListing[];
    search_metadata?: { created_at?: string };
  };
  // Cached answers keep their original time, so "fetched" is honest about age.
  const created = data.search_metadata?.created_at ? new Date(data.search_metadata.created_at.replace(" UTC", "Z").replace(" ", "T")) : new Date();
  const fetchedAt = Number.isNaN(created.getTime()) ? new Date() : created;

  return { rows: data.shopping_results ?? [], fetchedAt };
}

/**
 * Every store selling one exact product, from Google's product page (SerpApi Immersive Product API).
 * Costs one more search from the monthly quota, so it runs once per new query and is cached like the search.
 */
export async function productStores(pageToken: string, apiKey: string): Promise<StoreListing[]> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_immersive_product");
  url.searchParams.set("page_token", pageToken);
  url.searchParams.set("more_stores", "true");
  url.searchParams.set("api_key", apiKey);
  const res = await fetch(url, { next: { revalidate: 60 * 60 * 6 } });
  if (!res.ok) throw new Error(`Store lookup failed (${res.status})`);
  const data = (await res.json()) as { product_results?: { stores?: StoreListing[] } };
  return data.product_results?.stores ?? [];
}
