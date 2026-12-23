import type { Offer } from "@/lib/types";

/**
 * Sample offers used when no price API key is set, so the site works for anyone
 * cloning the repo. These are NOT live prices and the UI labels them as samples.
 */
const catalog: { keywords: string[]; offers: Offer[] }[] = [
  {
    keywords: ["iphone 16 pro"],
    offers: [
      { title: "Apple iPhone 16 Pro 256GB", storeName: "Best Buy", price: 1099.99, url: "https://www.bestbuy.com" },
      { title: "Apple iPhone 16 Pro 256GB", storeName: "Apple", price: 1099, url: "https://www.apple.com" },
      { title: "Apple iPhone 16 Pro 256GB", storeName: "Target", price: 1099.99, url: "https://www.target.com" },
      { title: "Apple iPhone 16 Pro 256GB", storeName: "Verizon", price: 1099.99, url: "https://www.verizon.com" },
    ],
  },
  {
    keywords: ["iphone 16"],
    offers: [
      { title: "Apple iPhone 16 128GB", storeName: "Best Buy", price: 799.99, url: "https://www.bestbuy.com" },
      { title: "Apple iPhone 16 128GB", storeName: "Apple", price: 799, url: "https://www.apple.com" },
      { title: "Apple iPhone 16 128GB", storeName: "Walmart", price: 779, listPrice: 799, url: "https://www.walmart.com" },
    ],
  },
  {
    // The home page's sample: Rakuten pays 1% on headphones like these at Best Buy, so all three savings are real.
    keywords: ["bose", "quietcomfort"],
    offers: [
      { title: "Bose QuietComfort Headphones", storeName: "Best Buy", price: 199, listPrice: 249, url: "https://www.bestbuy.com" },
      { title: "Bose QuietComfort Headphones", storeName: "Amazon", price: 199.99, listPrice: 249, url: "https://www.amazon.com" },
      { title: "Bose QuietComfort Headphones", storeName: "Target", price: 209.99, listPrice: 249, url: "https://www.target.com" },
      { title: "Bose QuietComfort Headphones", storeName: "Walmart", price: 204, listPrice: 249, url: "https://www.walmart.com" },
    ],
  },
  {
    keywords: ["airpods", "airpods pro"],
    offers: [
      { title: "Apple AirPods Pro 2", storeName: "Best Buy", price: 199, listPrice: 249, url: "https://www.bestbuy.com" },
      { title: "Apple AirPods Pro 2", storeName: "Amazon", price: 199.99, listPrice: 249, url: "https://www.amazon.com" },
      { title: "Apple AirPods Pro 2", storeName: "Target", price: 209.99, listPrice: 249, url: "https://www.target.com" },
      { title: "Apple AirPods Pro 2", storeName: "Walmart", price: 204, listPrice: 249, url: "https://www.walmart.com" },
      { title: "Apple AirPods Pro 2", storeName: "Apple", price: 249, url: "https://www.apple.com" },
    ],
  },
  {
    keywords: ["dyson", "vacuum", "v15"],
    offers: [
      { title: "Dyson V15 Detect", storeName: "Best Buy", price: 649.99, listPrice: 749.99, url: "https://www.bestbuy.com" },
      { title: "Dyson V15 Detect", storeName: "Macy's", price: 699.99, url: "https://www.macys.com" },
      { title: "Dyson V15 Detect", storeName: "Amazon", price: 659, listPrice: 749.99, url: "https://www.amazon.com" },
      { title: "Dyson V15 Detect", storeName: "The Home Depot", price: 649.99, listPrice: 749.99, url: "https://www.homedepot.com" },
    ],
  },
  {
    keywords: ["nike", "pegasus", "running shoes", "shoes"],
    offers: [
      { title: "Nike Pegasus 41", storeName: "Nike", price: 140, url: "https://www.nike.com" },
      { title: "Nike Pegasus 41", storeName: "Dick's Sporting Goods", price: 139.99, url: "https://www.dickssportinggoods.com" },
      { title: "Nike Pegasus 41", storeName: "Kohl's", price: 140, url: "https://www.kohls.com" },
      { title: "Nike Pegasus 41", storeName: "Amazon", price: 135.5, listPrice: 140, url: "https://www.amazon.com" },
    ],
  },
  {
    keywords: ["laptop", "macbook", "macbook air"],
    offers: [
      { title: "MacBook Air 13-inch (M4)", storeName: "Best Buy", price: 899, listPrice: 999, url: "https://www.bestbuy.com" },
      { title: "MacBook Air 13-inch (M4)", storeName: "Amazon", price: 849, listPrice: 999, url: "https://www.amazon.com" },
      { title: "MacBook Air 13-inch (M4)", storeName: "B&H Photo", price: 899, listPrice: 999, url: "https://www.bhphotovideo.com" },
      { title: "MacBook Air 13-inch (M4)", storeName: "Apple", price: 999, url: "https://www.apple.com" },
    ],
  },
  {
    keywords: ["sony", "wh-1000xm5", "xm5", "headphones"],
    offers: [
      { title: "Sony WH-1000XM5", storeName: "Crutchfield", price: 309, listPrice: 399.99, url: "https://www.crutchfield.com" },
      { title: "Sony WH-1000XM5", storeName: "Best Buy", price: 329.99, listPrice: 399.99, url: "https://www.bestbuy.com" },
      { title: "Sony WH-1000XM5", storeName: "Amazon", price: 338, listPrice: 399.99, url: "https://www.amazon.com" },
      { title: "Sony WH-1000XM5", storeName: "Target", price: 349.99, listPrice: 399.99, url: "https://www.target.com" },
    ],
  },
];

export const DEMO_EXAMPLES = ["Bose QuietComfort", "Dyson V15", "iPhone", "MacBook Air"];

/** A vague query ("iphone") gets a question back instead of a guess. */
export function demoAmbiguity(query: string): string[] | undefined {
  return query.trim().toLowerCase() === "iphone" ? ["iPhone 16 Pro 256GB", "iPhone 16 128GB"] : undefined;
}

export function demoOffers(query: string): Offer[] {
  const q = query.toLowerCase();
  const hit = catalog.find((c) => c.keywords.some((k) => q.includes(k)));
  return hit ? hit.offers : [];
}
