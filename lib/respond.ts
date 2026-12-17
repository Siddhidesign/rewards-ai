import { cards, CARDS_AS_OF, CARDS_VERIFIED } from "@/data/cards";
import { RAKUTEN_AS_OF, RAKUTEN_VERIFIED } from "@/data/stores";
import { rankOffers } from "@/lib/stack";
import type { Offer, SearchResponse } from "@/lib/types";

const STALE_MS = 6 * 60 * 60 * 1000;

export function buildResponse(args: {
  query: string;
  offers: Offer[];
  cardIds: string[];
  mode: SearchResponse["mode"];
  fetchedAt: Date;
  priceSourceName: string;
  didYouMean?: string[];
  alternatives?: string[];
  message?: string;
}): SearchResponse {
  const { query, offers, cardIds, mode, fetchedAt, priceSourceName, message } = args;
  // Live searches pick one product (lib/match.ts); only the demo still asks.
  const didYouMean = args.didYouMean;
  return {
    query,
    mode,
    results: didYouMean ? [] : rankOffers(offers, cardIds),
    didYouMean,
    alternatives: args.alternatives?.length ? args.alternatives : undefined,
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
