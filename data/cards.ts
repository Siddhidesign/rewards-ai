import type { Card } from "@/lib/types";

/**
 * Published earn rates for popular US cards, each read on the issuer's own page on
 * CARDS_CHECKED (Citi Custom Cash is the one exception, see `unconfirmed`).
 * Points and miles are valued at 1 cent each (conservative).
 * Rotating 5% categories are not counted; they show as a caveat.
 * To refresh: reopen each issuer page, fix what changed, then move the date.
 */
export const CARDS_CHECKED = "2026-12-23";
/** Issuers change rates rarely, so a check counts as current for this long. Then lines read "Estimate". */
export const CARDS_FRESH_DAYS = 90;

const list: Card[] = [
  { id: "citi-double-cash", name: "Citi Double Cash", issuer: "Citi", base: 2, rates: [], currency: "cash" },
  { id: "wf-active-cash", name: "Wells Fargo Active Cash", issuer: "Wells Fargo", base: 2, rates: [], currency: "cash" },
  { id: "cap1-venture-x", name: "Capital One Venture X", issuer: "Capital One", base: 2, rates: [], currency: "points" },
  { id: "cap1-venture", name: "Capital One Venture", issuer: "Capital One", base: 2, rates: [], currency: "points" },
  { id: "chase-freedom-unlimited", name: "Chase Freedom Unlimited", issuer: "Chase", base: 1.5, currency: "points",
    rates: [{ on: ["drugstore"], pct: 3 }] },
  { id: "cap1-quicksilver", name: "Capital One Quicksilver", issuer: "Capital One", base: 1.5, rates: [], currency: "cash" },
  { id: "chase-freedom-flex", name: "Chase Freedom Flex", issuer: "Chase", base: 1, currency: "points",
    rates: [{ on: ["drugstore"], pct: 3 }],
    caveat: "Earns 5% if this store is in this quarter's rotating category (activate first)." },
  { id: "discover-it", name: "Discover it Cash Back", issuer: "Discover", base: 1, rates: [], currency: "cash",
    caveat: "Earns 5% if this store is in this quarter's rotating category (activate first)." },
  { id: "chase-sapphire-preferred", name: "Chase Sapphire Preferred", issuer: "Chase", base: 1, currency: "points",
    rates: [] },
  { id: "chase-sapphire-reserve", name: "Chase Sapphire Reserve", issuer: "Chase", base: 1, currency: "points", rates: [] },
  { id: "chase-prime-visa", name: "Prime Visa", issuer: "Chase", base: 1, currency: "cash",
    rates: [{ on: ["amazon"], pct: 5, note: "with a Prime membership" }],
    caveat: "Without Prime it earns 3% at Amazon." },
  { id: "amex-blue-cash-everyday", name: "Blue Cash Everyday", issuer: "American Express", base: 1, currency: "cash",
    rates: [
      { on: ["online_retail", "amazon", "walmart", "target", "apple", "home_improvement", "drugstore", "warehouse"], pct: 3, note: "US online purchases, up to $6,000 a year", cap: 6000 },
      { on: ["supermarket"], pct: 3, note: "US supermarkets, up to $6,000 a year", cap: 6000 },
    ],
    caveat: "3% applies when you buy online; in-store purchases at most stores earn 1%." },
  { id: "amex-blue-cash-preferred", name: "Blue Cash Preferred", issuer: "American Express", base: 1, currency: "cash",
    rates: [{ on: ["supermarket"], pct: 6, note: "US supermarkets, up to $6,000 a year", cap: 6000 }] },
  { id: "amex-gold", name: "American Express Gold", issuer: "American Express", base: 1, currency: "points",
    rates: [{ on: ["supermarket"], pct: 4, note: "US supermarkets, up to $25,000 a year", cap: 25000 }] },
  { id: "amex-platinum", name: "American Express Platinum", issuer: "American Express", base: 1, rates: [], currency: "points" },
  { id: "citi-custom-cash", name: "Citi Custom Cash", issuer: "Citi", base: 1, currency: "cash",
    rates: [
      { on: ["home_improvement", "drugstore", "supermarket"], pct: 5, note: "if it is your top category this month, up to $500", cap: 500 },
    ],
    caveat: "Citi closed this card to new applicants on May 28, 2026. Existing cards still work.",
    unconfirmed: "Citi no longer lists this card's rates, so this one comes from NerdWallet." },
  { id: "citi-strata-premier", name: "Citi Strata Premier", issuer: "Citi", base: 1, currency: "points",
    rates: [{ on: ["supermarket"], pct: 3 }] },
  { id: "bofa-customized-cash", name: "Bank of America Customized Cash", issuer: "Bank of America", base: 1, currency: "cash",
    rates: [
      { on: ["online_retail", "amazon", "walmart", "target", "apple", "home_improvement", "drugstore"], pct: 3, note: "if online shopping is your chosen category; 3% and 2% tiers share $2,500 a quarter", cap: 2500 },
      { on: ["supermarket", "costco", "warehouse"], pct: 2, note: "grocery and wholesale clubs, within the same $2,500 a quarter", cap: 2500 },
    ],
    caveat: "New cards earn 6% in the chosen category for the first year." },
  { id: "cap1-savor", name: "Capital One Savor", issuer: "Capital One", base: 1, currency: "cash",
    rates: [{ on: ["supermarket"], pct: 3, note: "grocery stores, not superstores like Walmart and Target" }] },
  { id: "wf-autograph", name: "Wells Fargo Autograph", issuer: "Wells Fargo", base: 1, rates: [], currency: "points" },
  { id: "target-circle", name: "Target Circle Card", issuer: "Target", base: 0, currency: "cash",
    rates: [{ on: ["target"], pct: 5, note: "at Target and Target.com only" }],
    caveat: "Works only at Target." },
  { id: "costco-citi", name: "Costco Anywhere Visa", issuer: "Citi", base: 1, currency: "cash",
    rates: [{ on: ["costco"], pct: 2, note: "at Costco and Costco.com" }] },
  { id: "apple-card", name: "Apple Card", issuer: "Goldman Sachs", base: 1, currency: "cash",
    rates: [{ on: ["apple"], pct: 3, note: "at Apple" }],
    caveat: "Earns 2% with Apple Pay, and 3% with Apple Pay at Nike and Walgreens." },
];

/** Card art by issuer (plain colour fields, no issuer artwork). */
const ART: Record<string, [string, string]> = {
  Chase: ["#1a3a6b", "#2d5fa8"], Citi: ["#0b3d6e", "#1e6fb8"], "Capital One": ["#0c2b45", "#3a5a78"],
  "American Express": ["#2b6f8f", "#7fb2c8"], "Wells Fargo": ["#8a1c1c", "#c43b2f"], Discover: ["#d9661a", "#f39a4a"],
  "Bank of America": ["#012169", "#c8102e"], Target: ["#b30000", "#e63c3c"], "Goldman Sachs": ["#d9d9d9", "#f5f5f5"],
};
const ART_BY_ID: Record<string, [string, string]> = {
  "amex-gold": ["#9c7a3c", "#d9b66a"], "amex-platinum": ["#8c8f94", "#d3d6da"], "chase-sapphire-reserve": ["#1b2433", "#3b4a63"],
  "cap1-venture-x": ["#1c1c1e", "#46464a"], "chase-prime-visa": ["#1b2836", "#3a4f66"],
};

export const cards: Card[] = list.map((c) => ({ ...c, art: ART_BY_ID[c.id] ?? ART[c.issuer] ?? ["#333", "#666"] }));

/** Cards most people carry, shown first in the picker. */
export const POPULAR_CARD_IDS = [
  "chase-freedom-unlimited", "citi-double-cash", "amex-blue-cash-everyday", "chase-sapphire-preferred",
  "cap1-quicksilver", "discover-it", "amex-gold", "chase-prime-visa",
];
