import { findStore } from "@/data/stores";
import type { Offer } from "@/lib/types";

/** A raw shopping row, before we decide whether to trust it. */
export interface RawListing {
  title?: string;
  source?: string;
  extracted_price?: number;
  extracted_old_price?: number;
  second_hand_condition?: string;
  product_link?: string;
  link?: string;
  thumbnail?: string;
}

const USED = /\b(pre-?owned|used|refurb(ished)?|renewed|open[- ]box|like new|for parts)\b/i;
/** Multipacks and cases price a different thing than one item. */
const MULTI = /\b(pack of \d+|\d+\s*-?\s*(pack|pk|pcs?|pieces|count case)\b|case of \d+|\d+\s*\/\s*case|carton|bulk)\b/i;

/** Why a listing is left out, or null when we keep it. */
/** Sites where most listings come from individual sellers. */
const MARKETPLACES = new Set(["ebay"]);
/** Made to order: not the same item at another store. */
const CUSTOM = /\b(custom|personali[sz]ed|engraved|monogram(med)?)\b/i;

export function rejectReason(r: RawListing): "used" | "marketplace" | "unknown_store" | "multipack" | "custom" | "no_price" | null {
  if (!r.source || typeof r.extracted_price !== "number" || r.extracted_price <= 0) return "no_price";
  if (r.second_hand_condition || USED.test(r.title ?? "")) return "used";
  // "Walmart - SellerName", "eBay - sellername": a marketplace seller, not the store itself.
  if (/\s-\s/.test(r.source)) return "marketplace";
  const store = findStore(r.source);
  if (!store) return "unknown_store";
  if (MARKETPLACES.has(store.id)) return "marketplace";
  if (MULTI.test(r.title ?? "")) return "multipack";
  if (CUSTOM.test(r.title ?? "")) return "custom";
  return null;
}

const STOP = new Set(["the", "and", "with", "for", "in", "of", "a", "an", "new", "men", "mens", "women", "womens", "oz", "fl", "inch", "count", "ct"]);

/** Lowercase words, with brand noise and punctuation stripped. */
export function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/(\d)(oz|fl|in|gb|tb|ct|count|pk|pack|ml|qt)\b/g, "$1 $2")
    .replace(/[^a-z0-9.]+/g, " ")
    .split(" ")
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => (w.length > 1 || /\d/.test(w)) && !STOP.has(w));
}

/** Words that name a model or size (contain a digit): V15, 501, 10311, 3, 40. */
const modelWords = (s: string) => new Set(words(s).filter((w) => /\d/.test(w)));

function overlap(a: string[], b: string[]): number {
  const B = new Set(b);
  const hit = a.filter((w) => B.has(w)).length;
  return a.length ? hit / a.length : 0;
}

/** Words that make a different version of a product: Creami vs Creami Deluxe, V15 vs V15 Complete. */
const VARIANT = new Set(["pro", "plus", "max", "mini", "ultra", "lite", "xl", "deluxe", "swirl", "scoop", "origin", "complete", "absolute",
  "total", "extra", "select", "slim", "fluted", "protour", "iceflow", "flip", "kit", "bundle", "set", "refill", "case", "cover"]);
const variants = (s: string) => new Set(words(s).filter((w) => VARIANT.has(w)));
/** "Console + Zelda", "Bundle", "with 6 piece accessories": more than the product. */
const BUNDLE = /\s\+\s|\bbundle\b|\bwith \d+ ?(piece|pc)\b|\baccessor(y|ies) kit\b/i;

/** Same product: same model words, same version words, and most of the other words. */
function sameProduct(anchor: string, title: string): boolean {
  const av = variants(anchor);
  const tv = variants(title);
  if (av.size !== tv.size || [...av].some((v) => !tv.has(v))) return false;
  if (BUNDLE.test(anchor) !== BUNDLE.test(title)) return false;
  const am = modelWords(anchor);
  const tm = modelWords(title);
  for (const m of am) if (!tm.has(m)) return false;
  // Extra model words in the other title (Pro 3 vs Pro) mean a different product.
  // A model code like NC301 also counts when the anchor has none.
  for (const m of tm) if (!am.has(m) && (am.size > 0 || /[a-z]/.test(m))) return false;
  const aw = words(anchor).filter((w) => !/\d/.test(w));
  const tw = words(title).filter((w) => !/\d/.test(w));
  // Without a model number to agree on, the names must match more closely.
  return am.size > 0 ? Math.max(overlap(aw, tw), overlap(tw, aw)) >= 0.5 : Math.min(overlap(aw, tw), overlap(tw, aw)) >= 0.6;
}

export interface Picked {
  /** Offers for the one product we chose, one per store. */
  offers: Offer[];
  /** Other products the search found, for a "Not this one?" swap. */
  alternatives: string[];
  /** Rows dropped, by reason, for the checks panel. */
  dropped: Record<string, number>;
}

/**
 * Turn raw shopping rows into one confident product.
 * 1. Keep only new items sold by stores we know.
 * 2. Anchor on the first (most relevant) row that covers the query best.
 * 3. Keep the anchor's product at every store; drop prices far below the rest.
 */
export function pickProduct(query: string, rows: RawListing[]): Picked {
  const dropped: Record<string, number> = {};
  const kept: RawListing[] = [];
  for (const r of rows) {
    const why = rejectReason(r);
    if (why) dropped[why] = (dropped[why] ?? 0) + 1;
    else kept.push(r);
  }
  if (!kept.length) return { offers: [], alternatives: [], dropped };

  const qw = words(query);
  const qm = modelWords(query);
  const score = (t: string) => {
    let s = overlap(qw, words(t));
    for (const m of qm) if (!modelWords(t).has(m)) s -= 0.5;
    // Prefer the plain product over versions and bundles the shopper did not type.
    for (const v of variants(t)) if (!qw.includes(v)) s -= 0.2;
    if (BUNDLE.test(t) && !BUNDLE.test(query)) s -= 0.5;
    return s;
  };
  // Most relevant first among the best-covering rows.
  const best = Math.max(...kept.map((r) => score(r.title ?? "")));
  const anchor = kept.find((r) => score(r.title ?? "") >= best - 0.01)!;
  const anchorTitle = anchor.title ?? query;

  const offers: Offer[] = [];
  const seen = new Set<string>();
  const alternatives: string[] = [];
  for (const r of kept) {
    const t = r.title ?? query;
    if (!sameProduct(anchorTitle, t)) {
      if (alternatives.length < 3 && !alternatives.some((a) => sameProduct(a, t))) alternatives.push(t);
      continue;
    }
    const store = findStore(r.source!)!;
    if (seen.has(store.id)) continue;
    seen.add(store.id);
    offers.push({
      title: t,
      storeName: store.name,
      price: r.extracted_price!,
      listPrice: typeof r.extracted_old_price === "number" && r.extracted_old_price > r.extracted_price! ? r.extracted_old_price : undefined,
      url: r.product_link ?? r.link ?? "",
      image: r.thumbnail,
    });
  }

  // A price under half the middle price is almost always a wrong item or a listing error.
  const sorted = offers.map((o) => o.price).sort((a, b) => a - b);
  const mid = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const sane = offers.filter((o) => sorted.length < 3 || o.price >= mid * 0.5);
  if (sane.length < offers.length) dropped.price_outlier = offers.length - sane.length;

  return { offers: sane, alternatives, dropped };
}

/**
 * A pasted link becomes search words when its address names the product
 * (target.com/p/lego-botanicals-orchid-10311/...). Returns null for links that
 * only carry an id (amazon.com/dp/B0...), which we cannot read yet.
 */
export function queryFromLink(input: string): string | null | undefined {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return undefined; // not a link
  }
  const parts = u.pathname
    .split("/")
    .filter((p) => p.includes("-") && /[a-z]{3}/i.test(p))
    .sort((a, b) => b.length - a.length);
  if (!parts[0]) return null;
  const q = parts[0].split("-").filter((w) => w && !/^[a-z]?\d{6,}$/i.test(w)).join(" ");
  return words(q).length >= 2 ? q : null;
}
