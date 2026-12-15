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
  const known = new Set<string>();
  const add = (n: number) => {
    known.add(n.toFixed(2));
    known.add(String(n));
    if (Number.isInteger(n)) known.add(n.toFixed(0));
  };
  [s.offer.price, s.rakuten.pct, s.rakuten.dollars, s.finalPrice, s.totalSaved].forEach(add);
  if (s.card) [s.card.pct, s.card.dollars].forEach(add);

  const found = text.match(/\$?\d[\d,]*(?:\.\d+)?%?/g) ?? [];
  return found
    .filter((f) => f.startsWith("$") || f.endsWith("%"))
    .every((f) => known.has(f.replace(/[$%,]/g, "")));
}
