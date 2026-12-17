import { describe, expect, it } from "vitest";
import { pickProduct, queryFromLink, rejectReason } from "@/lib/match";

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
