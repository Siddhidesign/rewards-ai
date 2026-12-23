import { checkStatus } from "@/lib/fresh";
import type { Store } from "@/lib/types";

/**
 * Rakuten cash back by store. There is no public Rakuten API, so this table is kept by
 * hand: every store was opened (or searched for) on rakuten.com on RAKUTEN_CHECKED.
 * "Was 2%" on Rakuten means a temporary boost; those carry a rakutenNote.
 * Many stores pay nothing on some products. Those limits live in RAKUTEN_RULES.
 * To refresh: reopen each rakutenUrl, copy the rate and terms, then move the date.
 */
export const RAKUTEN_CHECKED = "2026-12-23";
/** Rakuten rates move weekly, so a check counts as current for this long. Then lines read "Estimate". */
export const RAKUTEN_FRESH_DAYS = 7;

const r = (slug: string) => `https://www.rakuten.com/shop/${slug}`;

const list: Store[] = [
  { id: "amazon", name: "Amazon", aliases: ["amazon", "amazon.com", "amazon.com - seller"], category: "amazon", rakutenPct: 0 },
  { id: "walmart", name: "Walmart", aliases: ["walmart", "walmart.com", "walmart - seller"], category: "walmart", rakutenPct: 0 },
  { id: "target", name: "Target", aliases: ["target", "target.com"], category: "target", rakutenPct: 1, rakutenUrl: r("target") },
  { id: "bestbuy", name: "Best Buy", aliases: ["best buy", "bestbuy.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("bestbuy"), rakutenNote: "Rakuten pays up to 10% on some brands; we count the 1% most products earn." },
  { id: "costco", name: "Costco", aliases: ["costco", "costco.com", "costco wholesale"], category: "costco", refuses: ["American Express", "Discover"], rakutenPct: 0 },
  { id: "apple", name: "Apple", aliases: ["apple", "apple.com", "apple store"], category: "apple", rakutenPct: 2, rakutenUrl: r("apple") },
  { id: "ebay", name: "eBay", aliases: ["ebay", "ebay.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("ebay") },
  { id: "samsung", name: "Samsung", aliases: ["samsung", "samsung.com", "samsung electronics"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("samsung") },
  { id: "dell", name: "Dell", aliases: ["dell", "dell.com", "dell technologies"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("delltechnologies") },
  { id: "hp", name: "HP", aliases: ["hp", "hp.com", "hp store"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("hp") },
  { id: "lenovo", name: "Lenovo", aliases: ["lenovo", "lenovo.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("lenovo") },
  { id: "microsoft", name: "Microsoft", aliases: ["microsoft", "microsoft store", "microsoft.com"], category: "online_retail", rakutenPct: 0 },
  { id: "newegg", name: "Newegg", aliases: ["newegg", "newegg.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("newegg") },
  { id: "bhphoto", name: "B&H Photo", aliases: ["b&h photo-video-audio", "b&h photo", "b&h", "bhphotovideo.com"], category: "online_retail", rakutenPct: 0 },
  { id: "macys", name: "Macy's", aliases: ["macy's", "macys", "macys.com"], category: "online_retail", rakutenPct: 7, rakutenUrl: r("macys"), rakutenNote: "Boosted from 2% for now. Items sold by other sellers on Macy's earn 1.5%." },
  { id: "nordstrom", name: "Nordstrom", aliases: ["nordstrom", "nordstrom.com"], category: "online_retail", rakutenPct: 0 },
  { id: "kohls", name: "Kohl's", aliases: ["kohl's", "kohls", "kohls.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("kohls") },
  { id: "nike", name: "Nike", aliases: ["nike", "nike.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("nike"), rakutenNote: "New releases and some Jordans earn nothing." },
  { id: "adidas", name: "adidas", aliases: ["adidas", "adidas.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("adidas"), rakutenNote: "Boosted from 2% for now." },
  { id: "sephora", name: "Sephora", aliases: ["sephora", "sephora.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("sephora") },
  { id: "ulta", name: "Ulta Beauty", aliases: ["ulta", "ulta beauty", "ulta.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("ultabeauty"), rakutenNote: "Rakuten pays 10% if you choose in-store pickup; we count 2%." },
  { id: "wayfair", name: "Wayfair", aliases: ["wayfair", "wayfair.com"], category: "online_retail", rakutenPct: 0 },
  { id: "homedepot", name: "The Home Depot", aliases: ["the home depot", "home depot", "homedepot.com"], category: "home_improvement", rakutenPct: 0 },
  { id: "lowes", name: "Lowe's", aliases: ["lowe's", "lowes", "lowes.com"], category: "home_improvement", rakutenPct: 1, rakutenUrl: r("lowes") },
  { id: "walgreens", name: "Walgreens", aliases: ["walgreens", "walgreens.com"], category: "drugstore", rakutenPct: 2, rakutenUrl: r("walgreens") },
  { id: "cvs", name: "CVS", aliases: ["cvs", "cvs pharmacy", "cvs.com"], category: "drugstore", rakutenPct: 3, rakutenUrl: r("cvs") },
  { id: "oldnavy", name: "Old Navy", aliases: ["old navy", "oldnavy.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("oldnavy") },
  { id: "gap", name: "Gap", aliases: ["gap", "gap.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("gap") },
  { id: "staples", name: "Staples", aliases: ["staples", "staples.com"], category: "online_retail", rakutenPct: 4, rakutenUrl: r("staples"), rakutenNote: "Boosted from 2% for now." },
  { id: "officedepot", name: "Office Depot", aliases: ["office depot", "office depot officemax", "officedepot.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("officedepot") },
  { id: "dicks", name: "Dick's Sporting Goods", aliases: ["dick's sporting goods", "dicks sporting goods", "dickssportinggoods.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("dickssportinggoods") },
  { id: "chewy", name: "Chewy", aliases: ["chewy", "chewy.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("chewy") },
  { id: "gamestop", name: "GameStop", aliases: ["gamestop", "gamestop.com"], category: "online_retail", rakutenPct: 0 },
  { id: "dyson", name: "Dyson", aliases: ["dyson", "dyson official", "dyson.com"], category: "online_retail", rakutenPct: 1, rakutenUrl: r("dyson"), rakutenNote: "Accessories, parts and refurbished items earn nothing." },
  { id: "sharkninja", name: "SharkNinja", aliases: ["sharkninja", "ninja kitchen", "sharkninja.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("sharkninja"), rakutenNote: "Parts and accessories earn nothing." },
  { id: "lego", name: "LEGO", aliases: ["lego", "lego.com", "lego store"], category: "online_retail", rakutenPct: 2.5, rakutenUrl: r("lego"), rakutenNote: "Exclusives and hard-to-find sets earn 1.5%." },
  { id: "barnesnoble", name: "Barnes & Noble", aliases: ["barnes & noble", "barnes and noble", "barnesandnoble.com"], category: "online_retail", rakutenPct: 0 },
  { id: "academy", name: "Academy Sports", aliases: ["academy sports + outdoors", "academy sports & outdoors", "academy sports", "academy.com"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("academysportsoutdoors"), rakutenNote: "Clearance and sale items earn nothing." },
  { id: "stanley", name: "Stanley 1913", aliases: ["stanley 1913", "stanley1913.com", "stanley"], category: "online_retail", rakutenPct: 2, rakutenUrl: r("stanley1913"), rakutenNote: "Some sale items earn nothing." },
  { id: "basspro", name: "Bass Pro Shops", aliases: ["bass pro shops", "bass pro", "basspro.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("bassproshops") },
  { id: "cabelas", name: "Cabela's", aliases: ["cabela's", "cabelas", "cabelas.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("cabelas") },
  { id: "scheels", name: "Scheels", aliases: ["scheels", "scheels.com"], category: "online_retail", rakutenPct: 3, rakutenUrl: r("scheels") },
  { id: "kroger", name: "Kroger", aliases: ["kroger", "kroger.com"], category: "supermarket", rakutenPct: 0 },
  { id: "bjs", name: "BJ's Wholesale Club", aliases: ["bj's wholesale club", "bj's", "bjs.com"], category: "warehouse", rakutenPct: 0 },
  { id: "dollargeneral", name: "Dollar General", aliases: ["dollar general", "dollargeneral.com"], category: "online_retail", rakutenPct: 0 },
  { id: "samsclub", name: "Sam's Club", aliases: ["sam's club", "sams club", "samsclub.com"], category: "warehouse", rakutenPct: 1, rakutenUrl: r("samsclub") },
  { id: "verizon", name: "Verizon", aliases: ["verizon", "verizon.com"], category: "online_retail", rakutenPct: 0 },
];

/** Logo tile colours; letters stand in for logos until real ones are licensed. */
const BRANDS: Record<string, [string, string, string]> = {
  amazon: ["#131921", "#ff9900", "a"], walmart: ["#0071dc", "#ffc220", "W"], target: ["#cc0000", "#ffffff", "T"],
  bestbuy: ["#0046be", "#fff200", "BB"], costco: ["#e31837", "#ffffff", "C"], apple: ["#1d1d1f", "#ffffff", "A"],
  ebay: ["#ffffff", "#e53238", "e"], samsung: ["#1428a0", "#ffffff", "S"], dell: ["#007db8", "#ffffff", "D"],
  hp: ["#0096d6", "#ffffff", "hp"], lenovo: ["#e2231a", "#ffffff", "L"], microsoft: ["#2f2f2f", "#ffffff", "M"],
  newegg: ["#ff6600", "#ffffff", "n"], bhphoto: ["#222222", "#ffffff", "B&H"], macys: ["#e21a2c", "#ffffff", "M"],
  nordstrom: ["#000000", "#ffffff", "N"], kohls: ["#6d0e3e", "#ffffff", "K"], nike: ["#111111", "#ffffff", "N"],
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

/** A product rule from a store's Rakuten terms. The first match wins. */
interface RakutenRule {
  match: RegExp;
  pct: number;
  /** The sentence on a product's receipt line. */
  note: string;
  /** The same products as a short label, for the store page. */
  what: string;
}

const GIFT_CARD: RakutenRule = { match: /\bgift ?cards?\b/i, pct: 0, note: "Rakuten pays nothing on gift cards.", what: "gift cards" };
const APPLE = /\b(apple(?! (cider|juice|pie|sauce))|airpods?|iphones?|ipads?|macbooks?|imacs?|homepods?|airtags?)\b/i;
const BEATS = /\bbeats\b/i;
const COMPUTER = /\b(laptops?|desktops?|notebook pc|gaming pc|all-in-one pc)\b(?! (bag|sleeve|stand|backpack|case|desk))/i;
const CONSOLE = /\bconsole\b|^(sony )?(playstation ?5|ps5)\b(?!.*(controller|headset|game\b))|^(microsoft )?xbox series\b(?!.*(controller|headset|game\b))|^nintendo switch\b(?!.*(controller|joy-con|case|game\b))/i;
const ELECTRONICS = /\b(headphones?|earbuds?|earphones?|speakers?|sound ?bars?|tvs?|televisions?|laptops?|tablets?|chromebooks?|(smart)?phones?|cameras?|consoles?|monitors?|printers?|routers?|smart ?watch(es)?|kindle|[oq]led|echo (dot|show|pop)|drones?|projectors?|ssd|playstation|ps5|xbox|nintendo)\b/i;
const FURNITURE = /\b(mattress(es)?|sofas?|couch(es)?|sectionals?|recliners?|dressers?|nightstands?|bed frames?|dining tables?|coffee tables?|bookcases?|armchairs?)\b/i;
const GUNS: RakutenRule = { match: /\b(rifles?|pistols?|shotguns?|handguns?|firearms?|ammo|ammunition)\b/i, pct: 0, note: "Rakuten pays nothing on firearms and ammunition.", what: "firearms and ammunition" };
const none = (match: RegExp, what: string, store: string, label = what): RakutenRule => ({ match, pct: 0, note: `Rakuten pays nothing on ${what} at ${store}.`, what: label });

/** Limits copied from each store's Rakuten page. `otherwise` replaces the store rate when nothing matches. */
const RAKUTEN_RULES: Record<string, { rules: RakutenRule[]; otherwise?: { pct: number; note: string; what: string } }> = {
  bestbuy: { rules: [
    none(APPLE, "Apple products", "Best Buy"), none(BEATS, "Beats", "Best Buy"), none(CONSOLE, "game consoles", "Best Buy"),
    { match: COMPUTER, pct: 0, note: "Rakuten skips most laptops and desktops at Best Buy. Some brands earn 1% or more, so check.", what: "most laptops and desktops" },
    none(/\b(routers?|modems?|mesh wi-?fi|range extenders?)\b/i, "Wi-Fi gear", "Best Buy"),
    none(/^(?!.*\b(ring|blink)\b).*\bsecurity cam(era)?s?\b/i, "most security cameras", "Best Buy"),
    none(/\b(drills?|impact drivers?|guitars?|ukuleles?|digital pianos?)\b/i, "tools and instruments", "Best Buy"),
  ] },
  target: {
    rules: [
      none(APPLE, "Apple products", "Target"),
      none(/\b(vacuums?|blenders?|mixers?|air fryers?|coffee ?makers?|espresso|ice cream makers?|toasters?|heaters?|humidifiers?|legos?|toys?|dolls?|puzzles?|games?|diapers?|wipes|formula|detergent|paper towels?|books?|bikes?|bicycles?|tennis|baby (lotion|wash|shampoo|oil|powder))\b/i, "appliances, toys, books, sports gear and household basics", "Target"),
      none(ELECTRONICS, "electronics", "Target"),
      { match: /\b(dress(es)?|t-?shirts?|shirts?|tees?|jeans|pants|leggings|shorts|skirts?|sweaters?|hoodies?|sweatshirts?|jackets?|coats?|socks|underwear|bras?|pajamas?|sneakers?|shoes?|boots?|sandals?|slippers?|handbags?|purses?|wallets?|belts?|hats?|beanies?|scarf|scarves|gloves|necklaces?|earrings?|bracelets?|strollers?|car seats?|cribs?|bassinets?|high chairs?|chairs?|tables?|desks?|cookware|skillets?|fry(ing)? pans?|saucepans?|dutch ovens?|bakeware|knife sets?|tumblers?|water bottles?|dinnerware|glassware|mugs?|lamps?|rugs?|curtains?|pillows?|blankets?|comforters?|duvets?|quilts?|sheet sets?|towels?|vases?|mirrors?|wall art|candles?|moisturi[sz](er|ers|ing)|cleansers?|serums?|lotions?|sunscreen|shampoos?|conditioners?|mascara|lipsticks?|perfumes?|cologne|deodorants?)\b/i, pct: 1, note: "Rakuten pays 1% on this kind of item at Target. Drive Up orders earn nothing.", what: "clothing, home goods, beauty and baby gear" },
      { match: FURNITURE, pct: 1, note: "Rakuten pays 1% on furniture at Target.", what: "furniture" },
    ],
    otherwise: { pct: 0, note: "Rakuten pays 1% on only some Target categories, and we could not match this item to one. Check before you buy.", what: "anything outside the categories that earn" },
  },
  apple: {
    rules: [
      // "Apple Watch with Sport Band" is a watch, not a band.
      none(/^(apple )?(watch (series|ultra|se)|macbook|imac|mac (mini|studio|pro))\b(?!.*\brefurbished)/i, "Macs and Apple Watch", "Apple"),
      none(/\b(airpods?|homepods?|apple tv|vision pro)\b/i, "this product", "Apple", "AirPods, HomePod, Apple TV and Vision Pro"),
      { match: /\b(airtags?|refurbished|watch band|sport band|sport loop|solo loop|milanese loop|cases?|folio|magic (mouse|keyboard|trackpad)|smart keyboard|beats|applecare|magsafe charger|power adapter|cables?|apple pencil)\b/i, pct: 2, note: "Rakuten pays 2% on accessories, Beats and refurbished items at Apple.", what: "accessories, Beats and refurbished items" },
    ],
    otherwise: { pct: 0, note: "Rakuten pays 2% on accessories at Apple, but nothing on iPhone, iPad, Mac, Watch or AirPods.", what: "iPhone and iPad" },
  },
  ebay: { rules: [none(APPLE, "Apple products", "eBay"), none(ELECTRONICS, "electronics", "eBay"), none(/\b(books?|dvds?|blu-ray|vinyl|video games?|guitars?)\b/i, "books, music, movies and games", "eBay")] },
  samsung: { rules: [
    none(/\b(ssd|micro ?sd|memory card|flash drive|usb drive)\b/i, "memory", "Samsung"),
    { match: /\b(tvs?|televisions?|the frame|oled|qled)\b/i, pct: 1, note: "TVs earn 1% at Samsung.", what: "TVs" },
    { match: /\b(refrigerators?|washers?|dryers?|dishwashers?|ranges?|microwaves?|ovens?|vacuums?)\b/i, pct: 3, note: "Home appliances earn 3% at Samsung, boosted from 2% for now.", what: "home appliances (boosted for now)" },
  ] },
  hp: { rules: [
    none(/\b(ink|toner|cartridges?)\b/i, "ink and toner", "HP"),
    { match: /\b(laptops?|desktops?|omen|envy|pavilion|spectre|omnibook|victus)\b/i, pct: 1, note: "Home laptops and desktops earn 1% at HP.", what: "home laptops and desktops" },
  ] },
  lenovo: { rules: [none(/\blegion go\b/i, "Legion Go", "Lenovo")] },
  dell: { rules: [none(/\b(refurbished|jbl)\b/i, "refurbished and JBL items", "Dell")] },
  macys: { rules: [
    none(APPLE, "Apple products", "Macy's"),
    none(/\b(birkenstocks?|bcbg|hugo boss|mango|pandora|marc jacobs|sunglasses|books?)\b/i, "this brand or category", "Macy's", "sunglasses, books, and brands like Birkenstock, Pandora and Marc Jacobs"),
    { match: FURNITURE, pct: 1.5, note: "Furniture and mattresses earn 1.5% at Macy's.", what: "furniture and mattresses" },
    { match: ELECTRONICS, pct: 1.5, note: "Electronics earn 1.5% at Macy's.", what: "electronics" },
  ] },
  kohls: { rules: [
    none(APPLE, "Apple products", "Kohl's"), none(CONSOLE, "game systems", "Kohl's"),
    none(/\b(beats|jlab|bissell|crocs|google|nest|amazon|kindle|fire tv|echo (dot|show|pop)|nintendo|playstation|xbox)\b/i, "this brand", "Kohl's", "Beats, Crocs, Bissell, Google, Amazon devices, Nintendo and PlayStation"),
  ] },
  adidas: { rules: [
    none(/\b(y-3|fear of god|bad bunny|wales bonner|pharrell|edison chen|song for the mute|willy chavarria)\b/i, "collaborations", "adidas"),
    { match: /\b(samba|gazelle|spezial|evo sl)\b/i, pct: 2, note: "Samba, Gazelle, Spezial and EVO SL earn 2% at adidas.", what: "Samba, Gazelle, Spezial and EVO SL" },
  ] },
  ulta: { rules: [none(/\bdior\b/i, "Dior", "Ulta Beauty")] },
  staples: { rules: [
    none(APPLE, "iPads and Apple computers", "Staples"),
    none(COMPUTER, "computers", "Staples"), none(/\b(tablets?|kindle|e-?readers?)\b|\bhp\b.*\bprinters?\b/i, "tablets, e-readers and HP printers", "Staples"),
    { match: /\b(ink|toner)\b/i, pct: 2, note: "Ink and toner earn 2% at Staples.", what: "ink and toner" },
    { match: ELECTRONICS, pct: 2, note: "Tech earns 2% at Staples.", what: "other tech" },
  ] },
  chewy: { rules: [none(/\b(flea|tick|prescription)\b/i, "prescriptions and flea and tick products", "Chewy")] },
  dyson: { rules: [none(/\b(refurbished|replacement|spare|hushjet mini)\b/i, "parts and refurbished items", "Dyson")] },
  sharkninja: { rules: [none(/\b(replacement|spare parts?)\b/i, "parts and accessories", "SharkNinja")] },
  stanley: { rules: [none(/\b(steel cooler|post malone|olivia rodrigo|caitlin clark|jennie|messi|loveshackfancy|karol g|nelly korda|kacey musgraves|lainey wilson|tyla|arsenal|juventus|paris saint-germain|dream weaver|country gold)\b/i, "collaborations and steel coolers", "Stanley 1913")] },
  samsclub: { rules: [
    none(/\b(iphones?|ipads?|smartphones?|cell phones?|detergent|paper towels?|toilet paper|diapers?|snacks?|coffee pods?|vitamins?|tires?|mypillow)\b/i, "phones, iPads, groceries and household basics", "Sam's Club"),
  ] },
  academy: { rules: [GUNS] }, basspro: { rules: [GUNS] }, cabelas: { rules: [GUNS] }, scheels: { rules: [GUNS] },
};

const BOOST = /boosted from ([\d.]+)% for now\.?\s*/i;

/** Boosts end without notice, so once our check is old we count the usual rate instead. */
function settle(pct: number, note: string | undefined, now: Date): { pct: number; note?: string } {
  const usual = note?.match(BOOST)?.[1];
  if (!usual || checkStatus(RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS, now) === "verified") return { pct, note };
  return { pct: Number(usual), note: `Rakuten paid ${pct}% when we last checked. We count the usual ${usual}% until we check again.` };
}

/** What Rakuten pays on one product at one store, with the reason when it differs from the store rate. */
export function rakutenRate(store: Store, title: string, now = new Date()): { pct: number; note?: string } {
  if (store.rakutenPct === 0) return { pct: 0, note: "Rakuten pays no cash back at this store." };
  // "Case for iPhone 16" is not an Apple product: judge the item, not what it fits.
  const item = title.replace(/\b(for|fits|compatible with)\s+(the\s+|your\s+)?(apple|iphone|ipad|airpods?|macbook|ps5|playstation|xbox|nintendo|laptops?|tvs?)\b.*$/i, "").trim() || title;
  if (GIFT_CARD.match.test(item)) return { pct: 0, note: GIFT_CARD.note };
  const limits = RAKUTEN_RULES[store.id];
  const hit = limits?.rules.find((rule) => rule.match.test(item));
  if (hit) return settle(hit.pct, hit.note, now);
  return limits?.otherwise ?? settle(store.rakutenPct, store.rakutenNote, now);
}

export interface StoreTerms {
  /** The store rate, before product rules. 0 means Rakuten pays nothing here. */
  pct: number;
  /** The usual rate, while Rakuten is running a boost. */
  was?: number;
  /** True when only the products in `rates` earn, instead of everything not ruled out. */
  someOnly: boolean;
  /** Products with their own rate, highest first. */
  rates: { what: string; pct: number }[];
  /** Products that earn nothing. */
  nothing: string[];
  /** Anything else worth knowing, without the boost sentence that `was` already carries. */
  note?: string;
}

/** A store's whole Rakuten deal for its page. Same rules as rakutenRate, so the two cannot disagree. */
export function storeTerms(store: Store, now = new Date()): StoreTerms {
  if (store.rakutenPct === 0) return { pct: 0, someOnly: false, rates: [], nothing: [] };
  const limits = RAKUTEN_RULES[store.id];
  const rules = limits?.rules ?? [];
  const otherwise = limits?.otherwise;
  const boost = store.rakutenNote?.match(BOOST);
  const base = settle(store.rakutenPct, store.rakutenNote, now);
  const boosted = base.pct === store.rakutenPct;
  return {
    pct: base.pct,
    was: boost && boosted ? Number(boost[1]) : undefined,
    someOnly: otherwise?.pct === 0,
    rates: rules.filter((x) => x.pct > 0).map(({ what, pct, note }) => ({ what, pct: settle(pct, note, now).pct })).sort((a, b) => b.pct - a.pct),
    nothing: [...rules.filter((x) => x.pct === 0).map((x) => x.what), ...(otherwise?.pct === 0 ? [otherwise.what] : []), GIFT_CARD.what],
    note: store.rakutenNote?.replace(BOOST, "") || undefined,
  };
}

/** One line per store for the store list. */
export const storeRows = () =>
  stores.map((store) => {
    const { pct, was, someOnly } = storeTerms(store);
    return { store, pct, was, someOnly };
  });
