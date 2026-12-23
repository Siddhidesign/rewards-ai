import type { Store } from "@/lib/types";

/**
 * Rakuten cash back by store. Dec 17, 2026 spot check on rakuten.com: Walmart, Target,
 * Macy's, eBay, Dick's match; GameStop (coupons only) and Kohl's (2%) fixed; Dyson (10%,
 * boosted from 1%) and SharkNinja (4%, boosted from 2%) added. Best Buy is "up to 9%" by
 * category; we keep its 1% floor. Boosted rates fall back after sales.
 * Dec 23, 2026: Macy's 7% (boosted), Walgreens 2%; added LEGO (up to 2.5%), Academy 2%,
 * Bass Pro, Cabela's, Scheels 3%; Barnes & Noble, Stanley 1913, Kroger, BJ's and Dollar
 * General are not on Rakuten (0%).
 *
 * Rakuten base cash back by store. There is no public Rakuten API, so this is a
 * hand-kept table. Seed numbers are ESTIMATES; open each rakutenUrl, copy the
 * current base rate, and update RAKUTEN_AS_OF. Rates often go up during sales.
 */
export const RAKUTEN_AS_OF = "Estimates, not yet verified";
/** Flip to true once every rate above has been checked on rakuten.com. */
export const RAKUTEN_VERIFIED = false;

const r = (slug: string) => `https://www.rakuten.com/${slug}`;

const list: Store[] = [
  { id: "amazon", name: "Amazon", aliases: ["amazon", "amazon.com", "amazon.com - seller"], category: "amazon", rakutenPct: 0 },
  { id: "walmart", name: "Walmart", aliases: ["walmart", "walmart.com", "walmart - seller"], category: "walmart", rakutenPct: 0 },
  { id: "target", name: "Target", aliases: ["target", "target.com"], category: "target", rakutenPct: 1, rakutenUrl: r("target.com") },
  { id: "bestbuy", name: "Best Buy", aliases: ["best buy", "bestbuy.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("bestbuy.com"), rakutenNote: "Rakuten pays up to 10% on some categories; we count the 1% floor." },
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
  { id: "macys", name: "Macy's", aliases: ["macy's", "macys", "macys.com"], category: "online_retail", rakutenPct: 7, rakutenUrl: r("macys.com"), rakutenNote: "Boosted from 2% for now." },
  { id: "nordstrom", name: "Nordstrom", aliases: ["nordstrom", "nordstrom.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("nordstrom.com") },
  { id: "kohls", name: "Kohl's", aliases: ["kohl's", "kohls", "kohls.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("kohls.com") },
  { id: "nike", name: "Nike", aliases: ["nike", "nike.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("nike.com") },
  { id: "adidas", name: "adidas", aliases: ["adidas", "adidas.com"], category: "online_retail", rakutenPct: 5, rakutenUrl: r("adidas.com") },
  { id: "sephora", name: "Sephora", aliases: ["sephora", "sephora.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("sephora.com") },
  { id: "ulta", name: "Ulta Beauty", aliases: ["ulta", "ulta beauty", "ulta.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("ulta.com") },
  { id: "wayfair", name: "Wayfair", aliases: ["wayfair", "wayfair.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("wayfair.com") },
  { id: "homedepot", name: "The Home Depot", aliases: ["the home depot", "home depot", "homedepot.com"], category: "home_improvement", rakutenPct: 1, rakutenUrl: r("homedepot.com") },
  { id: "lowes", name: "Lowe's", aliases: ["lowe's", "lowes", "lowes.com"], category: "home_improvement", rakutenPct: 1, rakutenUrl: r("lowes.com") },
  { id: "walgreens", name: "Walgreens", aliases: ["walgreens", "walgreens.com"], category: "drugstore", rakutenPct: 2, rakutenUrl: r("walgreens.com") },
  { id: "cvs", name: "CVS", aliases: ["cvs", "cvs pharmacy", "cvs.com"], category: "drugstore", rakutenPct: 3, rakutenUrl: r("cvs.com") },
  { id: "oldnavy", name: "Old Navy", aliases: ["old navy", "oldnavy.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("oldnavy.com") },
  { id: "gap", name: "Gap", aliases: ["gap", "gap.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("gap.com") },
  { id: "staples", name: "Staples", aliases: ["staples", "staples.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("staples.com") },
  { id: "officedepot", name: "Office Depot", aliases: ["office depot", "office depot officemax", "officedepot.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("officedepot.com") },
  { id: "dicks", name: "Dick's Sporting Goods", aliases: ["dick's sporting goods", "dicks sporting goods", "dickssportinggoods.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("dickssportinggoods.com") },
  { id: "chewy", name: "Chewy", aliases: ["chewy", "chewy.com"], category: "online_retail", rakutenPct: 0 },
  { id: "gamestop", name: "GameStop", aliases: ["gamestop", "gamestop.com"], category: "online_retail", rakutenPct: 0 },
  { id: "dyson", name: "Dyson", aliases: ["dyson", "dyson official", "dyson.com"], category: "online_retail", rakutenPct: 10, rakutenUrl: r("shop/dyson") },
  { id: "sharkninja", name: "SharkNinja", aliases: ["sharkninja", "ninja kitchen", "sharkninja.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("shop/sharkninja") },
  { id: "lego", name: "LEGO", aliases: ["lego", "lego.com", "lego store"], category: "online_retail", rakutenPct: 2.5, rakutenUrl: r("shop/lego"), rakutenNote: "Rakuten says up to 2.5%; some sets may earn less." },
  { id: "barnesnoble", name: "Barnes & Noble", aliases: ["barnes & noble", "barnes and noble", "barnesandnoble.com"], category: "online_retail", rakutenPct: 0 },
  { id: "academy", name: "Academy Sports", aliases: ["academy sports + outdoors", "academy sports & outdoors", "academy sports", "academy.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("shop/academy") },
  { id: "stanley", name: "Stanley 1913", aliases: ["stanley 1913", "stanley1913.com", "stanley"], category: "online_retail", rakutenPct: 0 },
  { id: "basspro", name: "Bass Pro Shops", aliases: ["bass pro shops", "bass pro", "basspro.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("shop/basspro") },
  { id: "cabelas", name: "Cabela's", aliases: ["cabela's", "cabelas", "cabelas.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("shop/cabelas") },
  { id: "scheels", name: "Scheels", aliases: ["scheels", "scheels.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("shop/scheels") },
  { id: "kroger", name: "Kroger", aliases: ["kroger", "kroger.com"], category: "supermarket", rakutenPct: 0 },
  { id: "bjs", name: "BJ's Wholesale Club", aliases: ["bj's wholesale club", "bj's", "bjs.com"], category: "costco", rakutenPct: 0 },
  { id: "dollargeneral", name: "Dollar General", aliases: ["dollar general", "dollargeneral.com"], category: "online_retail", rakutenPct: 0 },
  { id: "samsclub", name: "Sam's Club", aliases: ["sam's club", "sams club", "samsclub.com"], category: "costco", rakutenPct: 1, rakutenUrl: r("shop/samsclub") },
  { id: "verizon", name: "Verizon", aliases: ["verizon", "verizon.com"], category: "online_retail", rakutenPct: 0 },
];

/** Logo tile colours; letters stand in for logos until real ones are licensed. */
const BRANDS: Record<string, [string, string, string]> = {
  amazon: ["#131921", "#ff9900", "a"], walmart: ["#0071dc", "#ffc220", "W"], target: ["#cc0000", "#ffffff", "◎"],
  bestbuy: ["#0046be", "#fff200", "BB"], costco: ["#e31837", "#ffffff", "C"], apple: ["#1d1d1f", "#ffffff", ""],
  ebay: ["#ffffff", "#e53238", "e"], samsung: ["#1428a0", "#ffffff", "S"], dell: ["#007db8", "#ffffff", "D"],
  hp: ["#0096d6", "#ffffff", "hp"], lenovo: ["#e2231a", "#ffffff", "L"], microsoft: ["#2f2f2f", "#ffffff", "M"],
  newegg: ["#ff6600", "#ffffff", "n"], bhphoto: ["#222222", "#ffffff", "B&H"], macys: ["#e21a2c", "#ffffff", "★"],
  nordstrom: ["#000000", "#ffffff", "N"], kohls: ["#6d0e3e", "#ffffff", "K"], nike: ["#111111", "#ffffff", "✓"],
  adidas: ["#000000", "#ffffff", "a"], sephora: ["#000000", "#ffffff", "S"], ulta: ["#f26b3a", "#ffffff", "U"],
  wayfair: ["#7f187f", "#ffffff", "W"], homedepot: ["#f96302", "#ffffff", "HD"], lowes: ["#004990", "#ffffff", "L"],
  walgreens: ["#e31837", "#ffffff", "W"], cvs: ["#cc0000", "#ffffff", "CVS"], oldnavy: ["#003764", "#ffffff", "ON"],
  gap: ["#002f6c", "#ffffff", "GAP"], staples: ["#cc0000", "#ffffff", "S"], officedepot: ["#d6001c", "#ffffff", "OD"],
  dicks: ["#0b6e4f", "#ffffff", "D"], chewy: ["#1c49c2", "#ffffff", "c"], gamestop: ["#000000", "#ff0000", "G"],
  verizon: ["#000000", "#ee0000", "V"], dyson: ["#1d1d1f", "#ffffff", "d"], sharkninja: ["#1a1a1a", "#00b2a9", "N"],
  samsclub: ["#0067a0", "#ffffff", "S"], lego: ["#e3000b", "#ffd500", "L"], barnesnoble: ["#2a5135", "#ffffff", "B&N"],
  academy: ["#00467f", "#ffffff", "A"], stanley: ["#4a6b3a", "#ffffff", "S"], basspro: ["#1f4e2c", "#ffffff", "BP"],
  cabelas: ["#5b3a1a", "#ffffff", "C"], scheels: ["#c8102e", "#ffffff", "S"], kroger: ["#0c4da2", "#ffffff", "K"],
  bjs: ["#d71920", "#ffffff", "BJ"], dollargeneral: ["#ffd200", "#000000", "DG"],
};

export const stores: Store[] = list.map((st) => {
  const b = BRANDS[st.id];
  return b ? { ...st, brand: { bg: b[0], fg: b[1], mark: b[2] } } : st;
});

export function findStore(sourceName: string): Store | null {
  const s = sourceName.trim().toLowerCase();
  return stores.find((st) => st.aliases.includes(s)) ?? null;
}
