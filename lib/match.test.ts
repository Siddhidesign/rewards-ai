import { describe, expect, it } from "vitest";
import { isPart, mergeStores, pickProduct, queryFromLink, rejectReason } from "@/lib/match";

describe("rejectReason", () => {
  it("drops used, marketplace sellers, unknown stores and multipacks", () => {
    expect(rejectReason({ source: "eBay", title: "Dyson V15", extracted_price: 225, second_hand_condition: "pre-owned" })).toBe("used");
    expect(rejectReason({ source: "Best Buy", title: "Refurbished Dyson V15", extracted_price: 400 })).toBe("used");
    expect(rejectReason({ source: "Walmart - FutureTech", title: "Nintendo Switch 2", extracted_price: 629 })).toBe("marketplace");
    expect(rejectReason({ source: "thevenueeventspace.com", title: "Stanley Quencher", extracted_price: 15.6 })).toBe("unknown_store");
    expect(rejectReason({ source: "Walmart", title: "CeraVe Moisturizing Cream 16 Oz 12pc", extracted_price: 166 })).toBe("multipack");
    expect(rejectReason({ source: "Target", title: "LEGO Orchid", extracted_price: 39.99 })).toBeNull();
  });
});

describe("pickProduct", () => {
  it("keeps one product across stores and offers the rest as swaps", () => {
    const p = pickProduct("AirPods Pro", [
      { source: "eBay", title: "Apple AirPods Pro", extracted_price: 38.99, second_hand_condition: "pre-owned" },
      { source: "Apple", title: "Apple AirPods Pro 3 with Wrist Strap", extracted_price: 269 },
      { source: "Best Buy", title: "Apple AirPods Pro 3", extracted_price: 249 },
      { source: "Target", title: "Apple AirPods 4", extracted_price: 129 },
    ]);
    expect(p.offers.map((o) => o.storeName)).toEqual(["Apple", "Best Buy"]);
    expect(p.alternatives).toEqual(["Apple AirPods 4"]);
    expect(p.dropped.used).toBe(1);
  });
  it("drops a price far below the rest", () => {
    const p = pickProduct("Tide Pods 81 count", [
      { source: "Walmart", title: "Tide PODS 81 Count", extracted_price: 21.97 },
      { source: "Target", title: "Tide PODS 81ct", extracted_price: 22.99 },
      { source: "Amazon", title: "Tide PODS 81 Count", extracted_price: 5.14 },
    ]);
    expect(p.offers.map((o) => o.storeName)).toEqual(["Walmart", "Target"]);
  });
});

describe("queryFromLink", () => {
  it("reads a product name from the link address", () => {
    expect(queryFromLink("https://www.target.com/p/lego-botanicals-orchid-10311/-/A-81524640")).toBe("lego botanicals orchid 10311");
  });
  it("refuses links that only carry an id", () => {
    expect(queryFromLink("https://www.amazon.com/dp/B0CFPJYX7P")).toBeNull();
  });
  it("leaves plain words alone", () => {
    expect(queryFromLink("Dyson V15")).toBeUndefined();
  });
});

describe("every store for one product", () => {
  const rows = [
    { source: "Walmart - FutureTech", title: "Nintendo Switch 2", extracted_price: 629, multiple_sources: true, immersive_product_page_token: "tok-switch" },
    { source: "Best Buy", title: "Nintendo Switch 2 Console + The Legend Of Zelda", extracted_price: 569.98, immersive_product_page_token: "tok-bundle" },
  ];
  it("names the product from a reseller row but never shows the reseller's price", () => {
    const p = pickProduct("Nintendo Switch 2", rows, { anyStoreAnchor: true });
    expect(p.anchor).toEqual({ title: "Nintendo Switch 2", pageToken: "tok-switch" });
    expect(p.offers).toEqual([]);
    const offers = mergeStores(p, [
      { name: "Target", title: "Nintendo Switch 2", extracted_price: 449.99, link: "https://target.com/x" },
      { name: "Best Buy", title: "Nintendo Switch 2", extracted_price: 449.99, details_and_offers: ["In stock online"] },
      { name: "GameStop", title: "Nintendo Switch 2", extracted_price: 399.99, details_and_offers: ["Refurbished"] },
      { name: "eBay", title: "Nintendo Switch 2", extracted_price: 520 },
      { name: "Bob's Games", title: "Nintendo Switch 2", extracted_price: 300 },
    ]);
    expect(offers.map((o) => o.storeName).sort()).toEqual(["Best Buy", "Target"]);
    expect(p.dropped.used).toBe(1);
  });
  it("gives every store row the photo of the chosen product", () => {
    const p = pickProduct("Nintendo Switch 2", [
      { source: "Target", title: "Nintendo Switch 2", extracted_price: 449.99, thumbnail: "https://encrypted-tbn0.gstatic.com/x" },
    ]);
    const offers = mergeStores(p, [{ name: "Best Buy", title: "Nintendo Switch 2", extracted_price: 449.99 }]);
    expect(offers.map((o) => o.image)).toEqual(Array(2).fill("https://encrypted-tbn0.gstatic.com/x"));
  });
  it("skips a special edition the shopper did not type", () => {
    const p = pickProduct("Stanley Quencher 40 oz", [
      { source: "DICK'S Sporting Goods", title: "Stanley x Arsenal 40 oz. Quencher", extracted_price: 55 },
      { source: "Target", title: "Stanley Quencher H2.0 FlowState Tumbler 40oz", extracted_price: 45 },
    ]);
    expect(p.offers.map((o) => o.storeName)).toEqual(["Target"]);
  });
});

describe("closest match", () => {
  it("says which typed size the chosen product lacks", () => {
    const p = pickProduct("Tide Pods 81 count", [{ source: "Target", title: "Tide Oxi Odor Laundry Detergent Pods", extracted_price: 27.49 }]);
    expect(p.missing).toEqual(["81"]);
  });
});

describe("catalog numbers", () => {
  it("does not warn when stores leave out a LEGO set number other listings confirm", () => {
    const p = pickProduct("lego botanicals orchid 10311", [
      { source: "Target", title: "LEGO Botanicals Orchid", extracted_price: 49.99, multiple_sources: true, immersive_product_page_token: "t1" },
      { source: "Mercari", title: "LEGO Botanicals Orchid Building Set 10311 - New Toys & Collectibles", extracted_price: 40 },
    ], { anyStoreAnchor: true });
    expect(p.missing).toBeUndefined();
  });
  it("still warns about a missing size", () => {
    const p = pickProduct("Stanley Quencher 40 oz", [
      { source: "Target", title: "Stanley Quencher H2.0 30 oz", extracted_price: 35, multiple_sources: true, immersive_product_page_token: "t2" },
    ], { anyStoreAnchor: true });
    expect(p.missing).toEqual(["40"]);
  });
});

describe("one store's bundle is not the product", () => {
  it("names AirPods Pro from the listing many stores sell, not Apple's wrist strap bundle (live rows, Dec 23)", () => {
    const p = pickProduct("airpods pro", [
      { source: "eBay - diamondmarinellc", title: "Apple AirPods Pro with MagSafe Case", extracted_price: 78.5, multiple_sources: true, immersive_product_page_token: "a", second_hand_condition: "pre-owned" },
      { source: "Apple", title: "Apple AirPods Pro 3 with Wrist Strap", extracted_price: 269, immersive_product_page_token: "b" },
      { source: "eBay", title: "Apple AirPods Pro 3", extracted_price: 115, multiple_sources: true, immersive_product_page_token: "c" },
    ], { anyStoreAnchor: true });
    expect(p.anchor?.title).toBe("Apple AirPods Pro 3");
  });
});

describe("spare parts are not the product", () => {
  it("never lets ear pads win a headphone search", () => {
    const r = pickProduct("sony wh-1000xm5", [
      { title: "Sony WH-1000XM5 Ear Pads", extracted_price: 20, source: "Walmart" },
      { title: "Sony WH-1000XM5 Wireless Headphones", extracted_price: 298, source: "Best Buy" },
    ] as Parameters<typeof pickProduct>[1]);
    expect(r.offers.map((o) => o.storeName)).toEqual(["Best Buy"]);
  });
  it.each([
    ["sony wh-1000xm5", "Replacement Ear Cushions for Sony WH-1000XM5"],
    ["dyson v15", "Battery for Dyson V15 Detect"],
    ["dyson v15", "Dyson V15 Filter"],
    ["ninja creami", "Ninja CREAMi Pints 2 Pack"],
    ["iphone 17", "Apple iPhone 17 Clear Case with MagSafe"],
    ["apple watch series 11", "Apple Watch Series 11 Screen Protector"],
    ["kitchenaid mixer", "KitchenAid Mixer Stand"],
  ])("%s: drops %s", (q, t) => expect(isPart(q, t)).toBe(true));
  it.each([
    ["sony wh-1000xm5", "Sony WH-1000XM5 Wireless Headphones with Carrying Case"],
    ["airpods pro 3", "Apple AirPods Pro 3 Wireless Earbuds with MagSafe Charging Case"],
    ["airpods 4", "Apple AirPods 4 MagSafe Charging Case"],
    ["apple watch series 11", "Apple Watch Series 11 GPS 42mm Aluminum Case with Sport Band - M/L"],
    ["kitchenaid mixer", "KitchenAid Artisan Stand Mixer 5 Quart"],
    ["dyson v15", "Dyson V15 Detect Cordless Vacuum with 7 attachments"],
    ["ninja creami", "Ninja CREAMi Ice Cream Maker, 7 Programs, 2 Pints"],
    ["iphone 17 case", "Apple iPhone 17 Clear Case with MagSafe"],
    ["stanley tumbler", "Stanley Quencher H2.0 Tumbler 40 oz"],
    ["bose headphones", "Bose QuietComfort Headphones"],
  ])("%s: keeps %s", (q, t) => expect(isPart(q, t)).toBe(false));
  it("drops carrier phones and monthly prices but keeps unlocked ones", () => {
    expect(rejectReason({ title: "Apple iPhone 17 256GB Prepaid", extracted_price: 300, source: "Walmart" } as never)).toBe("tied");
    expect(rejectReason({ title: "Apple iPhone 17 $20/mo", extracted_price: 20, source: "Walmart" } as never)).toBe("tied");
    expect(rejectReason({ title: "Apple iPhone 17 256GB Unlocked", extracted_price: 799, source: "Best Buy" } as never)).not.toBe("tied");
  });
});
