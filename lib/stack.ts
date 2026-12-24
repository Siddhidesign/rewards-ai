import { cards as allCards } from "@/data/cards";
import { findStore, RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS, rakutenRate } from "@/data/stores";
import { checkStatus } from "@/lib/fresh";
import type { Card, CardPick, Category, Offer, StackedOffer } from "@/lib/types";

const cents = (n: number) => Math.round(n * 100) / 100;

/** The percent a card earns in a category, with the condition that applies. */
export function cardRate(card: Card, category: Category): { pct: number; note?: string; cap?: number } {
  let best: { pct: number; note?: string; cap?: number } = { pct: card.base };
  for (const r of card.rates) {
    if (r.on.includes(category) && r.pct > best.pct) best = { pct: r.pct, note: r.note, cap: r.cap };
  }
  return best;
}

/** What a card pays on one purchase, with the part over its spending cap earning the base rate. */
export function cardReward(card: Card, category: Category, price: number): { pct: number; dollars: number; note?: string } {
  const { pct, note, cap } = cardRate(card, category);
  if (!cap || price <= cap) return { pct, dollars: cents((price * pct) / 100), note };
  const dollars = cents((cap * pct + (price - cap) * card.base) / 100);
  // The rate shown is the one this purchase really earns, so it always matches the dollars.
  return { pct: cents((dollars / price) * 100), dollars, note: `${pct}% on the first $${cap.toLocaleString("en-US")}, then ${card.base}%` };
}

/**
 * With no cards picked we do not name a card the visitor may not own.
 * Flat 2% cash back cards are common and have no annual fee, so we use that.
 */
export const ANY_CARD: Card = {
  id: "any-2", name: "Any 2% cash back card", issuer: "Many banks", base: 2, rates: [], currency: "cash", art: ["#4a4a4a", "#8a8a8a"], generic: true,
};

/**
 * Best card for a purchase among the given cards; a plain 2% card if none given.
 * Cards the store does not take are left out, so the answer can be null.
 */
export function bestCard(price: number, category: Category, cardIds?: string[], refuses: string[] = []): CardPick | null {
  if (!cardIds || !cardIds.length) return { card: ANY_CARD, pct: 2, dollars: cents((price * 2) / 100) };
  const pool = allCards.filter((c) => cardIds.includes(c.id) && !refuses.includes(c.issuer));
  let pick: CardPick | null = null;
  for (const card of pool) {
    const reward = cardReward(card, category, price);
    if (!pick || reward.dollars > pick.dollars) pick = { card, ...reward };
  }
  return pick;
}

/**
 * Every card a store takes, best rate first. Cards we could not confirm with the issuer are
 * left out unless the visitor owns them.
 */
export function rankCards(category: Category, refuses: string[] = [], owned: string[] = []): { card: Card; pct: number; note?: string }[] {
  return allCards
    .filter((c) => !refuses.includes(c.issuer) && (!c.unconfirmed || owned.includes(c.id)))
    .map((card) => ({ card, ...cardRate(card, category) }))
    .filter((c) => c.pct > 0)
    .sort((a, b) => b.pct - a.pct);
}

/**
 * Stack store price, Rakuten cash back and card rewards into one real price.
 * Rakuten and card rewards both apply to the item price (before tax and shipping).
 * Stores we do not know are treated as general online retail with no Rakuten rate.
 */
export function stackOffer(offer: Offer, cardIds?: string[]): StackedOffer {
  const store = findStore(offer.storeName);
  const category: Category = store?.category ?? "online_retail";
  const { pct: rakutenPct, note: rakutenNote } = store ? rakutenRate(store, offer.title) : { pct: 0, note: undefined };
  const rakutenDollars = cents((offer.price * rakutenPct) / 100);
  const card = bestCard(offer.price, category, cardIds, store?.refuses);
  const cardDollars = card?.dollars ?? 0;
  const finalPrice = cents(offer.price - rakutenDollars - cardDollars);
  return {
    offer,
    store,
    rakuten: {
      pct: rakutenPct,
      dollars: rakutenDollars,
      url: store?.rakutenUrl,
      status: !store ? "unknown" : checkStatus(RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS),
      note: rakutenNote,
    },
    card,
    finalPrice,
    totalSaved: cents(offer.price - finalPrice),
  };
}

/** What one card pays on a purchase, or null when the store does not take it. */
export function cardAt(s: StackedOffer, card: Card): { pct: number; dollars: number; note?: string } | null {
  if (s.store?.refuses?.includes(card.issuer)) return null;
  return cardReward(card, s.store?.category ?? "online_retail", s.offer.price);
}

/** The same for two results that tell the visitor to do the same thing: same store, price, cash back and card. */
export function resultKey(s: StackedOffer): string {
  return [s.offer.storeName, s.offer.price, s.rakuten.pct, s.card?.card.id ?? "none"].join("|");
}

/** Stack every offer and sort by the real price, cheapest first. */
export function rankOffers(offers: Offer[], cardIds?: string[]): StackedOffer[] {
  return offers
    .filter((o) => Number.isFinite(o.price) && o.price > 0)
    .map((o) => stackOffer(o, cardIds))
    .sort((a, b) => a.finalPrice - b.finalPrice);
}
