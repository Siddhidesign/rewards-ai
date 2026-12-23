import type { RawListing, StoreListing } from "@/lib/match";
import { isQuotaResponse, LimitError, normalizeQuery, QUOTA_MESSAGE } from "@/lib/limits";


/**
 * Raw Google Shopping rows through SerpApi (lib/match.ts decides which to trust). Responses are cached for 6 hours by
 * Next's data cache, so repeat searches do not use the free monthly quota.
 */
export async function liveOffers(query: string, apiKey: string): Promise<{ rows: RawListing[]; fetchedAt: Date }> {
  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", normalizeQuery(query));
  url.searchParams.set("gl", "us");
  url.searchParams.set("hl", "en");
  url.searchParams.set("api_key", apiKey);

  const res = await fetch(url, { next: { revalidate: 60 * 60 * 6 }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) await fail(res, "Price lookup");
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
  const res = await fetch(url, { next: { revalidate: 60 * 60 * 6 }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) await fail(res, "Store lookup");
  const data = (await res.json()) as { product_results?: { stores?: StoreListing[] } };
  return data.product_results?.stores ?? [];
}

/** Turns a used-up plan into a LimitError so visitors see why, and anything else into a plain failure. */
async function fail(res: Response, what: string): Promise<never> {
  const body = await res.text().catch(() => "");
  if (isQuotaResponse(res.status, body)) throw new LimitError("quota", QUOTA_MESSAGE);
  throw new Error(`${what} failed (${res.status})`);
}
