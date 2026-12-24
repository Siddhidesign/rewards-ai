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
  multiple_sources?: boolean;
  /** Opens the product page that lists every store selling this exact product. */
  immersive_product_page_token?: string;
}

const USED = /\b(pre-?owned|used|refurb(ished)?|renewed|open[- ]box|like new|for parts)\b/i;
/** A phone tied to one carrier, or a price that is really a monthly payment. */
const TIED = /\b(prepaid|carrier[- ]locked|locked to|activation required|tracfone|straight talk|cricket wireless|simple mobile|boost mobile)\b|\/\s*mo(nth)?\b|\bper month\b|\bmonthly payments?\b/i;
/** Multipacks and cases price a different thing than one item. */
const MULTI = /\b(pack of \d+|\d+\s*-?\s*(pack|pk|pcs?|pieces|count case)\b|case of \d+|\d+\s*\/\s*case|carton|bulk)\b/i;

/** Why a listing is left out, or null when we keep it. */
/** Sites where most listings come from individual sellers. */
const MARKETPLACES = new Set(["ebay"]);
/** Made to order: not the same item at another store. */
const CUSTOM = /\b(custom|personali[sz]ed|engraved|monogram(med)?)\b/i;

export function rejectReason(r: RawListing): "used" | "tied" | "marketplace" | "unknown_store" | "multipack" | "custom" | "no_price" | null {
  if (!r.source || typeof r.extracted_price !== "number" || r.extracted_price <= 0) return "no_price";
  if (r.second_hand_condition || USED.test(r.title ?? "")) return "used";
  if (TIED.test(r.title ?? "")) return "tied";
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
  // So does a generation: Switch and Switch 2.
  for (const m of tm) if (!am.has(m) && (am.size > 0 || /[a-z]/.test(m) || /^[2-9]$/.test(m))) return false;
  const aw = words(anchor).filter((w) => !/\d/.test(w));
  const tw = words(title).filter((w) => !/\d/.test(w));
  // Without a model number to agree on, the names must match more closely.
  return am.size > 0 ? Math.max(overlap(aw, tw), overlap(tw, aw)) >= 0.5 : Math.min(overlap(aw, tw), overlap(tw, aw)) >= 0.6;
}

/** Things sold to go with a product. Seen after the product's name, they mean the listing is the add-on. */
const PART = /\b(ear ?(pads?|cushions?|tips?|hooks?)|batter(y|ies)|chargers?|charging (cable|dock|stand)|cables?|adapters?|pints?|lids?|straws?|straps?|bands?|cases?|covers?|skins?|sleeves?|screen protectors?|mounts?|stands?|remotes?|hoses?|brush ?(rolls?|heads?)|rollers?|filters?|attachments?|nozzles?|blades?|parts?|manual)\b/i;
const FITS = /\b(replacement|spare|compatible with|designed for|fits)\b/i;

/**
 * True when a title is a spare part or accessory for what the shopper typed: "Sony WH-1000XM5 Ear Pads"
 * for "sony wh-1000xm5", or "Battery for Dyson V15" for "dyson v15".
 */
export function isPart(query: string, title: string): boolean {
  if (PART.test(query) || FITS.test(query)) return false;
  if (FITS.test(title)) return true;
  const typed = new Set(words(query));
  const covers = (s: string) => words(s).filter((w) => typed.has(w)).length;
  // "Ear pads for Sony WH-1000XM5": what they typed only comes after "for".
  const [before, after] = title.split(/\bfor\b/i, 2);
  if (after && covers(after) > covers(before) && PART.test(before)) return true;
  // Extras named after "with", a comma or a dash come along with the product; they are not the product.
  let item = title.split(/\bwith\b|\bw\/|,|\s[-–|]\s|\(|\+/i)[0];
  // An Apple Watch is sold by its case and band, and AirPods come in one.
  if (/\bwatch\b/i.test(item)) item = item.replace(/\b(cases?|(sport |milanese |solo )?(bands?|loops?))\b/gi, " ");
  if (/\b(airpods|earbuds)\b/i.test(item)) item = item.replace(/\b(magsafe|wireless)? ?(charging )?case\b/gi, " ");
  // Only words after the product's name count: "Stand Mixer" is a mixer, "Mixer Stand" is not.
  const hits = [...item.matchAll(/[a-z0-9.-]+/gi)].filter((m) => words(m[0]).some((w) => typed.has(w)));
  const last = hits.at(-1);
  return PART.test(last ? item.slice(last.index + last[0].length) : item);
}

export interface Picked {
  /** Offers for the one product we chose, one per store. */
  offers: Offer[];
  /** Other products the search found, for a "Not this one?" swap. */
  alternatives: string[];
  /** Rows dropped, by reason, for the checks panel. */
  dropped: Record<string, number>;
  /** The product we chose, and its token for the every-store lookup when the search gave one. */
  anchor?: { title: string; pageToken?: string; image?: string };
  /** Sizes or model numbers the shopper typed that the chosen product does not have ("81"). */
  missing?: string[];
}

/** "Stanley x Arsenal": a special edition, unless the shopper typed it. */
const COLLAB = /\s[x×]\s+[A-Z0-9]/;

/** Reasons a row can still name the product even though we will not show its price. */
const ANCHOR_OK = new Set(["marketplace", "unknown_store", null]);

/**
 * Turn raw shopping rows into one confident product.
 * 1. Anchor on the most relevant row that covers the query best. With anyStoreAnchor, that row may
 *    come from any seller (its price is never shown); we only use it to name the product and to
 *    look up every store that sells it.
 * 2. Keep only new items from stores we know, for that same product.
 * 3. Drop prices far below the rest.
 */
export function pickProduct(query: string, rows: RawListing[], opts: { anyStoreAnchor?: boolean; skipTokens?: string[] } = {}): Picked {
  const dropped: Record<string, number> = {};
  const kept: RawListing[] = [];
  const candidates: RawListing[] = [];
  const collabOk = COLLAB.test(query);
  for (const r of rows) {
    let why: string | null = rejectReason(r);
    if (!why && !collabOk && COLLAB.test(r.title ?? "")) why = "custom";
    if (!why && isPart(query, r.title ?? "")) why = "part";
    if (why) dropped[why] = (dropped[why] ?? 0) + 1;
    else kept.push(r);
    const anchorable = ANCHOR_OK.has(why) && !isPart(query, r.title ?? "") && !(!collabOk && COLLAB.test(r.title ?? ""));
    // A seller's one-off listing only names itself; a product many stores sell names the product.
    const anyStoreOk = anchorable && !!r.immersive_product_page_token && (!why || !!r.multiple_sources);
    const skipped = !!r.immersive_product_page_token && !!opts.skipTokens?.includes(r.immersive_product_page_token);
    if ((opts.anyStoreAnchor ? anyStoreOk : !why) && !skipped) candidates.push(r);
  }
  if (!candidates.length) return { offers: [], alternatives: [], dropped };

  const qw = words(query);
  const qm = modelWords(query);
  const score = (t: string) => {
    let s = overlap(qw, words(t));
    // A missing size costs less than a missing name word: "Quencher" defines the product more than "40".
    for (const m of qm) if (!modelWords(t).has(m)) s -= 0.3;
    // A part number the shopper did not type (mfhp4) usually means a variant or a reseller's listing.
    for (const m of modelWords(t)) if (!qm.has(m) && /[a-z]/.test(m) && /\d/.test(m) && m.length > 3) s -= 0.2;
    // Prefer the plain product over versions and bundles the shopper did not type.
    for (const v of variants(t)) if (!qw.includes(v)) s -= 0.2;
    if (BUNDLE.test(t) && !BUNDLE.test(query)) s -= 0.5;
    // "with Wrist Strap", "with MagSafe Case": an add-on the shopper did not type.
    const extra = / with (.+)$/i.exec(t)?.[1];
    if (extra && words(extra).some((w) => !qw.includes(w))) s -= 0.15;
    return s;
  };
  // Most relevant first among the best-covering rows; a row many stores sell beats a one-off.
  const best = Math.max(...candidates.map((r) => score(r.title ?? "")));
  const top = candidates.filter((r) => score(r.title ?? "") >= best - 0.01);
  const known = (r: RawListing) => !rejectReason(r);
  // A product many stores sell names the product better than one store's own listing (Apple's "AirPods Pro 3
  // with Wrist Strap" is sold only by Apple), so multiple_sources wins over a known store.
  const anchor = top.find((r) => known(r) && r.multiple_sources) ?? top.find((r) => r.multiple_sources) ?? top.find(known) ?? top[0];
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
  // A catalog number (LEGO 10311) that store titles leave out is not a different size: when other listings
  // name the same product with that number, the anchor is that product, so no warning.
  const anchorNames = words(anchorTitle).filter((w) => !/\d/.test(w));
  const confirmedCode = (m: string) =>
    /^\d{4,}$/.test(m) &&
    rows.some((r) => modelWords(r.title ?? "").has(m) && overlap(anchorNames, words(r.title ?? "")) >= 0.8);
  const missing = [...qm].filter((m) => !modelWords(anchorTitle).has(m) && !confirmedCode(m));
  return {
    offers: dropOutliers(offers, dropped), alternatives, dropped,
    anchor: { title: anchorTitle, pageToken: anchor.immersive_product_page_token, image: anchor.thumbnail },
    missing: missing.length ? missing : undefined,
  };
}

/** A price under half the middle price is almost always a wrong item or a listing error. */
export function dropOutliers(offers: Offer[], dropped: Record<string, number>): Offer[] {
  const sorted = offers.map((o) => o.price).sort((a, b) => a - b);
  // With two prices the higher one is the yardstick: better to miss a deal than to show the wrong item.
  const mid = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const sane = offers.filter((o) => sorted.length < 2 || o.price >= mid * 0.5);
  if (sane.length < offers.length) dropped.price_outlier = (dropped.price_outlier ?? 0) + offers.length - sane.length;
  return sane;
}

/** One store's offer from the product page (every store selling this exact product). */
export interface StoreListing {
  name?: string;
  link?: string;
  title?: string;
  extracted_price?: number;
  extracted_original_price?: number;
  details_and_offers?: string[];
}

/**
 * Merge every store's offer for the chosen product into the search offers.
 * The product page lists the exact product, so only the store and condition are checked here.
 */
export function mergeStores(picked: Picked, stores: StoreListing[]): Offer[] {
  const byStore = new Map(picked.offers.map((o) => [findStore(o.storeName)!.id, o]));
  for (const s of stores) {
    const detail = (s.details_and_offers ?? []).join(" ");
    const why = rejectReason({ source: s.name, title: `${s.title ?? ""} ${detail}`, extracted_price: s.extracted_price });
    if (why) {
      picked.dropped[why] = (picked.dropped[why] ?? 0) + 1;
      continue;
    }
    const store = findStore(s.name!)!;
    // The product page's price is the store's current price for this exact item.
    byStore.set(store.id, {
      title: picked.anchor?.title ?? s.title ?? "",
      storeName: store.name,
      price: s.extracted_price!,
      listPrice: typeof s.extracted_original_price === "number" && s.extracted_original_price > s.extracted_price! ? s.extracted_original_price : undefined,
      url: s.link ?? "",
      // Store rows carry no photo, so they show the one of the product we chose.
      image: picked.anchor?.image,
    });
  }
  return dropOutliers([...byStore.values()], picked.dropped);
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
