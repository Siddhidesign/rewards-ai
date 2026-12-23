import type { StackedOffer } from "@/lib/types";

const money = (n: number) => `$${n.toFixed(2)}`;

/** Plain template used when there is no API key or the AI answer fails the check. */
export function templateExplanation(s: StackedOffer): string {
  const parts = [`Buy at ${s.offer.storeName} for ${money(s.offer.price)}`];
  if (s.rakuten.pct > 0) parts.push(`start from Rakuten for ${s.rakuten.pct}% back (${money(s.rakuten.dollars)})`);
  if (s.card) parts.push(`pay with ${s.card.card.name} for ${s.card.pct}% back (${money(s.card.dollars)})`);
  return `${parts.join(", ")}. That brings it to ${money(s.finalPrice)}.`;
}

/** Every dollar or percent figure in the AI's text must come from our numbers. */
export function usesOnlyKnownNumbers(text: string, s: StackedOffer): boolean {
  return checkNumbers(text, s).invented.length === 0;
}

/** Lists the $ and % figures in the text, prices written without a $, and any that are not in our data. */
export function checkNumbers(text: string, s: StackedOffer): { checked: number; invented: string[] } {
  const known = new Set<string>();
  const add = (n: number) => {
    known.add(n.toFixed(2));
    known.add(String(n));
    if (Number.isInteger(n)) known.add(n.toFixed(0));
  };
  [s.offer.price, s.rakuten.pct, s.rakuten.dollars, s.finalPrice, s.totalSaved].forEach(add);
  if (s.card) [s.card.pct, s.card.dollars].forEach(add);

  // The card's own conditions ("up to $6,000 a year") are ours too.
  for (const f of s.card?.note?.match(/\d[\d,]*(?:\.\d+)?/g) ?? []) add(Number(f.replace(/,/g, "")));

  const found = (text.match(/\$?\d[\d,]*(?:\.\d+)?(?:%|\s*(?:percent|dollars?|bucks|cents?)\b)?/gi) ?? []).filter((f) => /^\$|%$|[a-z]$|\.\d\d$/i.test(f));
  return { checked: found.length, invented: found.filter((f) => !known.has(f.replace(/[^\d.]/g, ""))) };
}

/** Longest note we show. The AI is asked for under 45 words. */
const MAX_WORDS = 60;

/** Signs that the AI is thinking out loud or showing a draft. */
const DRAFTING = /\b(wait|let me|correct(ed|ion|ing)|(need|have) to (correct|check|fix)|(final|revised|updated) version|version below|on second thought|scratch that|draft)\b/i;

/** Rakuten and the card are both used, so a note must never set one against the other. */
const AGAINST_RAKUTEN = /\b(beat(s|ing)?|better than|instead of|rather than|higher than|more than|over)\b.{0,50}\brakuten\b/i;

/** The AI sees one store and one card, so it cannot know how they rank. */
const RANKING = /\b(best|lowest|cheapest|highest|unbeatable|wins?|winner|winning)\b/i;

/** Why a note is not fit to show, or null when it is. Numbers are checked apart, by checkNumbers. */
export function noteProblem(text: string, s: StackedOffer): string | null {
  // Products, stores and cards may be called anything ("Best Buy"), so their names are not judged.
  const names = [s.offer.title, s.offer.storeName, s.card?.card.name].filter((n) => n !== undefined);
  const own = names.reduce((t, n) => t.replaceAll(n, "it"), text);
  if (/\n/.test(own) || DRAFTING.test(own)) return "The AI showed its drafts";
  if (own.split(/\s+/).length > MAX_WORDS) return "The AI note was too long";
  if (!text.includes(money(s.finalPrice))) return "The AI left out the final price";
  if (s.rakuten.dollars > 0 && (!/rakuten/i.test(own) || AGAINST_RAKUTEN.test(own))) return "The AI got the Rakuten step wrong";
  if (s.rakuten.dollars <= 0 && /rakuten/i.test(own)) return "The AI mentioned Rakuten, which pays nothing here";
  if (RANKING.test(own)) return "The AI made a claim we did not check";
  return null;
}
