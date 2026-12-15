import type { Store } from "@/lib/types";

/**
 * Rakuten base cash back by store. There is no public Rakuten API, so this is a
 * hand-kept table. Seed numbers are ESTIMATES; open each rakutenUrl, copy the
 * current base rate, and update RAKUTEN_AS_OF. Rates often go up during sales.
 */
export const RAKUTEN_AS_OF = "Estimates, not yet verified";

const r = (slug: string) => `https://www.rakuten.com/${slug}`;

export const stores: Store[] = [
  { id: "amazon", name: "Amazon", aliases: ["amazon", "amazon.com", "amazon.com - seller"], category: "amazon", rakutenPct: 0 },
  { id: "walmart", name: "Walmart", aliases: ["walmart", "walmart.com", "walmart - seller"], category: "walmart", rakutenPct: 0 },
  { id: "target", name: "Target", aliases: ["target", "target.com"], category: "target", rakutenPct: 1, rakutenUrl: r("target.com") },
  { id: "bestbuy", name: "Best Buy", aliases: ["best buy", "bestbuy.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("bestbuy.com") },
  { id: "costco", name: "Costco", aliases: ["costco", "costco.com", "costco wholesale"], category: "costco", rakutenPct: 0 },
  { id: "apple", name: "Apple", aliases: ["apple", "apple.com", "apple store"], category: "apple", rakutenPct: 0 },
  { id: "ebay", name: "eBay", aliases: ["ebay", "ebay.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("ebay.com") },
  { id: "samsung", name: "Samsung", aliases: ["samsung", "samsung.com", "samsung electronics"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("samsung.com") },
  { id: "dell", name: "Dell", aliases: ["dell", "dell.com", "dell technologies"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("dell.com") },
  { id: "hp", name: "HP", aliases: ["hp", "hp.com", "hp store"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("hp.com") },
  { id: "lenovo", name: "Lenovo", aliases: ["lenovo", "lenovo.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("lenovo.com") },
  { id: "microsoft", name: "Microsoft", aliases: ["microsoft", "microsoft store", "microsoft.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("microsoft.com") },
  { id: "newegg", name: "Newegg", aliases: ["newegg", "newegg.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("newegg.com") },
  { id: "bhphoto", name: "B&H Photo", aliases: ["b&h photo-video-audio", "b&h photo", "b&h", "bhphotovideo.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("bhphotovideo.com") },
  { id: "macys", name: "Macy's", aliases: ["macy's", "macys", "macys.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("macys.com") },
  { id: "nordstrom", name: "Nordstrom", aliases: ["nordstrom", "nordstrom.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("nordstrom.com") },
  { id: "kohls", name: "Kohl's", aliases: ["kohl's", "kohls", "kohls.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("kohls.com") },
  { id: "nike", name: "Nike", aliases: ["nike", "nike.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("nike.com") },
  { id: "adidas", name: "adidas", aliases: ["adidas", "adidas.com"], category: "online_retail", rakutenPct: 5, rakutenUrl: r("adidas.com") },
  { id: "sephora", name: "Sephora", aliases: ["sephora", "sephora.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("sephora.com") },
  { id: "ulta", name: "Ulta Beauty", aliases: ["ulta", "ulta beauty", "ulta.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("ulta.com") },
  { id: "wayfair", name: "Wayfair", aliases: ["wayfair", "wayfair.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("wayfair.com") },
  { id: "homedepot", name: "The Home Depot", aliases: ["the home depot", "home depot", "homedepot.com"], category: "home_improvement", rakutenPct: 1, rakutenUrl: r("homedepot.com") },
  { id: "lowes", name: "Lowe's", aliases: ["lowe's", "lowes", "lowes.com"], category: "home_improvement", rakutenPct: 1, rakutenUrl: r("lowes.com") },
  { id: "walgreens", name: "Walgreens", aliases: ["walgreens", "walgreens.com"], category: "drugstore", rakutenPct: 3, rakutenUrl: r("walgreens.com") },
  { id: "cvs", name: "CVS", aliases: ["cvs", "cvs pharmacy", "cvs.com"], category: "drugstore", rakutenPct: 3, rakutenUrl: r("cvs.com") },
  { id: "oldnavy", name: "Old Navy", aliases: ["old navy", "oldnavy.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("oldnavy.com") },
  { id: "gap", name: "Gap", aliases: ["gap", "gap.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("gap.com") },
  { id: "staples", name: "Staples", aliases: ["staples", "staples.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("staples.com") },
  { id: "officedepot", name: "Office Depot", aliases: ["office depot", "office depot officemax", "officedepot.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("officedepot.com") },
  { id: "dicks", name: "Dick's Sporting Goods", aliases: ["dick's sporting goods", "dicks sporting goods", "dickssportinggoods.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("dickssportinggoods.com") },
  { id: "chewy", name: "Chewy", aliases: ["chewy", "chewy.com"], category: "online_retail", rakutenPct: 0 },
  { id: "gamestop", name: "GameStop", aliases: ["gamestop", "gamestop.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("gamestop.com") },
  { id: "verizon", name: "Verizon", aliases: ["verizon", "verizon.com"], category: "online_retail", rakutenPct: 0 },
];

export function findStore(sourceName: string): Store | null {
  const s = sourceName.trim().toLowerCase();
  return stores.find((st) => st.aliases.includes(s)) ?? null;
}
