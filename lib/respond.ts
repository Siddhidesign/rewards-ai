import { cards, CARDS_AS_OF, CARDS_VERIFIED } from "@/data/cards";
import { RAKUTEN_AS_OF, RAKUTEN_VERIFIED } from "@/data/stores";
import { rankOffers } from "@/lib/stack";
import type { Offer, SearchResponse } from "@/lib/types";

const STALE_MS = 6 * 60 * 60 * 1000;

/**
 * When results are for clearly different products (iPhone 16 vs 16 Pro), ask the shopper
 * which one they mean instead of guessing. Returns up to 4 distinct product names.
 */
export function ambiguity(offers: Offer[]): string[] | undefined {
  const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/).slice(0, 4).join(" ");
  const groups = new Map<string, string>();
  for (const o of offers) if (!groups.has(key(o.title))) groups.set(key(o.title), o.title);
  if (groups.size < 3) return undefined;
  const top = Math.max(...[...groups.keys()].map((k) => offers.filter((o) => key(o.title) === k).length));
  return top / offers.length < 0.6 ? [...groups.values()].slice(0, 4) : undefined;
}

export function buildResponse(args: {
  query: string;
  offers: Offer[];
  cardIds: string[];
  mode: SearchResponse["mode"];
  fetchedAt: Date;
  priceSourceName: string;
  didYouMean?: string[];
  message?: string;
}): SearchResponse {
  const { query, offers, cardIds, mode, fetchedAt, priceSourceName, message } = args;
  const didYouMean = args.didYouMean ?? ambiguity(offers);
  return {
    query,
    mode,
    results: didYouMean ? [] : rankOffers(offers, cardIds),
    didYouMean,
    message,
    stale: Date.now() - fetchedAt.getTime() > STALE_MS,
    storesChecked: offers.length,
    dataAsOf: `Cards: ${CARDS_AS_OF}. Rakuten: ${RAKUTEN_AS_OF}.`,
    sources: {
      prices: { name: priceSourceName, live: mode === "live", fetchedAt: fetchedAt.toISOString() },
      rakuten: { name: "Rakuten store pages, kept by hand", asOf: RAKUTEN_AS_OF, status: RAKUTEN_VERIFIED ? "verified" : "estimate" },
      cards: { name: "Card issuers' published rates", asOf: CARDS_AS_OF, status: CARDS_VERIFIED ? "verified" : "estimate", count: cards.length },
    },
  };
}
