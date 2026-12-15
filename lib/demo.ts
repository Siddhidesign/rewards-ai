import type { Offer } from "@/lib/types";

/**
 * Sample offers used when no price API key is set, so the site works for anyone
 * cloning the repo. These are NOT live prices and the UI labels them as samples.
 */
const catalog: { keywords: string[]; offers: Offer[] }[] = [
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
];

export const DEMO_EXAMPLES = ["AirPods Pro", "Dyson V15", "Nike Pegasus", "MacBook Air"];

export function demoOffers(query: string): Offer[] {
  const q = query.toLowerCase();
  const hit = catalog.find((c) => c.keywords.some((k) => q.includes(k)));
  return hit ? hit.offers : [];
}
