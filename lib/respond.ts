import { cards, CARDS_CHECKED, CARDS_FRESH_DAYS } from "@/data/cards";
import { RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS } from "@/data/stores";
import { checkedOn, checkStatus } from "@/lib/fresh";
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
    dataAsOf: `Cards: ${checkedOn(CARDS_CHECKED)}. Rakuten: ${checkedOn(RAKUTEN_CHECKED)}.`,
    sources: {
      prices: { name: priceSourceName, live: mode === "live", fetchedAt: fetchedAt.toISOString() },
      rakuten: { name: "Rakuten store pages, kept by hand", asOf: checkedOn(RAKUTEN_CHECKED), status: checkStatus(RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS) },
      cards: { name: "Card issuers' published rates", asOf: checkedOn(CARDS_CHECKED), status: checkStatus(CARDS_CHECKED, CARDS_FRESH_DAYS), count: cards.length },
    },
  };
}
