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

/** Lists the $ and % figures in the text and any that are not in our data. */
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

  const found = (text.match(/\$?\d[\d,]*(?:\.\d+)?(?:%|\s*(?:percent|dollars?|bucks|cents?)\b)?/gi) ?? []).filter((f) => /^\$|%$|[a-z]$/i.test(f));
  return { checked: found.length, invented: found.filter((f) => !known.has(f.replace(/[^\d.]/g, ""))) };
}
