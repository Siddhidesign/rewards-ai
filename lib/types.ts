/** Where a purchase happens, as card issuers see it. */
export type Category =
  | "online_retail" // any US online store (most product purchases here)
  | "amazon"
  | "walmart"
  | "target"
  | "costco"
  | "warehouse" // Sam's Club and BJ's: Costco-only rates do not apply here
  | "apple"
  | "drugstore"
  | "home_improvement"
  | "supermarket";

export interface CardRate {
  /** Categories this rate applies to. */
  on: Category[];
  /** Percent back, e.g. 3 means 3% (points valued at 1 cent each). */
  pct: number;
  /** Short condition shown to the visitor, e.g. "up to $6,000 a year". */
  note?: string;
  /** The rate stops at this much spending per period; the rest earns the base rate. */
  cap?: number;
}

export interface Card {
  id: string;
  name: string;
  issuer: string;
  /** Rate on everything not listed in rates. */
  base: number;
  rates: CardRate[];
  /** "cash" or "points"; points are valued at 1 cent each. */
  currency: "cash" | "points";
  /** Card art colours. */
  art?: [string, string];
  /** Shown under the card when it wins. */
  caveat?: string;
  /** Set when the rate could not be read on the issuer's own page; says where it came from. */
  unconfirmed?: string;
  /** A stand-in for "any 2% card", used when the visitor has not picked cards. */
  generic?: boolean;
}

export interface Store {
  id: string;
  name: string;
  /** Names Google Shopping uses for this store (lowercase). */
  aliases: string[];
  category: Category;
  /** Card issuers this store does not take online. */
  refuses?: string[];
  /** Rakuten cash back % before product rules (see rakutenRate), 0 if Rakuten pays nothing there. */
  rakutenPct: number;
  rakutenUrl?: string;
  /** Shown with the rate, e.g. when Rakuten pays "up to" a higher rate on some categories. */
  rakutenNote?: string;
  /** Logo tile colours and letters (a stand-in until real logos are licensed). */
  brand?: { bg: string; fg: string; mark: string };
}

export interface Offer {
  title: string;
  storeName: string;
  price: number;
  /** Regular price before a sale, when the store shows one. */
  listPrice?: number;
  url: string;
  image?: string;
  /** Proof that this site found the offer, checked before an AI note is written about it. */
  sig?: string;
}

/** How sure we are about a number, shown next to it. */
export type Confidence = "verified" | "estimate" | "unknown";

export interface CardPick {
  card: Card;
  pct: number;
  dollars: number;
  note?: string;
}

export interface StackedOffer {
  offer: Offer;
  store: Store | null;
  /** verified/estimate: from our Rakuten table; unknown: store not in it, so we show 0% and never guess. */
  rakuten: { pct: number; dollars: number; url?: string; status: Confidence; note?: string };
  card: CardPick | null;
  finalPrice: number;
  totalSaved: number;
}

export interface Sources {
  prices: { name: string; live: boolean; fetchedAt: string };
  rakuten: { name: string; asOf: string; status: Confidence };
  cards: { name: string; asOf: string; status: Confidence; count: number };
}

export interface SearchResponse {
  query: string;
  mode: "live" | "demo";
  results: StackedOffer[];
  dataAsOf: string;
  message?: string;
  sources: Sources;
  /** Demo only: when the query could mean several products, we ask instead of guessing. */
  didYouMean?: string[];
  /** Other products the search found, offered as "Not this one?" swaps. */
  alternatives?: string[];
  /** Prices older than a few hours. */
  stale?: boolean;
  /** Stores checked, for the loading log and the checks panel. */
  storesChecked: number;
}

export interface Explanation {
  text: string;
  source: "ai" | "template";
  /** Guardrail result: how many $ and % figures were checked, and any the AI made up. */
  check?: { checked: number; invented: string[]; reason?: string };
}
