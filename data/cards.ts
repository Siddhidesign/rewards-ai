import type { Card } from "@/lib/types";

/**
 * Published earn rates for popular US cards.
 * Seed data written Dec 15, 2026 from issuers' public pages as remembered;
 * VERIFY each card against the issuer's site before launch and record the date
 * in CARDS_AS_OF. Points and miles are valued at 1 cent each (conservative).
 * Rotating 5% categories are not counted; they show as a caveat.
 */
export const CARDS_AS_OF = "Seed data, not yet verified";

export const cards: Card[] = [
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
    rates: [{ on: ["amazon"], pct: 5, note: "with a Prime membership" }] },
  { id: "amex-blue-cash-everyday", name: "Blue Cash Everyday", issuer: "American Express", base: 1, currency: "cash",
    rates: [
      { on: ["online_retail", "amazon", "walmart", "target", "apple", "home_improvement", "drugstore", "costco"], pct: 3, note: "US online purchases, up to $6,000 a year" },
      { on: ["supermarket"], pct: 3, note: "US supermarkets, up to $6,000 a year" },
    ],
    caveat: "3% applies when you buy online; in-store purchases at most stores earn 1%." },
  { id: "amex-blue-cash-preferred", name: "Blue Cash Preferred", issuer: "American Express", base: 1, currency: "cash",
    rates: [{ on: ["supermarket"], pct: 6, note: "US supermarkets, up to $6,000 a year" }] },
  { id: "amex-gold", name: "American Express Gold", issuer: "American Express", base: 1, currency: "points",
    rates: [{ on: ["supermarket"], pct: 4, note: "US supermarkets, up to $25,000 a year" }] },
  { id: "amex-platinum", name: "American Express Platinum", issuer: "American Express", base: 1, rates: [], currency: "points" },
  { id: "citi-custom-cash", name: "Citi Custom Cash", issuer: "Citi", base: 1, currency: "cash",
    rates: [
      { on: ["home_improvement", "drugstore", "supermarket"], pct: 5, note: "if it is your top category this month, up to $500" },
    ] },
  { id: "citi-strata-premier", name: "Citi Strata Premier", issuer: "Citi", base: 1, currency: "points",
    rates: [{ on: ["supermarket"], pct: 3 }] },
  { id: "bofa-customized-cash", name: "Bank of America Customized Cash", issuer: "Bank of America", base: 1, currency: "cash",
    rates: [
      { on: ["online_retail", "amazon", "walmart", "target", "apple", "home_improvement", "drugstore"], pct: 3, note: "if online shopping is your chosen category; 3% and 2% tiers share $2,500 a quarter" },
      { on: ["supermarket", "costco"], pct: 2, note: "grocery and wholesale clubs" },
    ] },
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
    caveat: "Earns 2% when you pay with Apple Pay." },
];
