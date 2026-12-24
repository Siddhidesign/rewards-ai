import { describe, expect, it } from "vitest";
import { bestCard, cardAt, rankOffers, resultKey, stackOffer } from "@/lib/stack";
import { cards } from "@/data/cards";
import { templateExplanation, usesOnlyKnownNumbers } from "@/lib/explain";
import { checkStatus } from "@/lib/fresh";

describe("stackOffer", () => {
  it("stacks store price, Rakuten and the chosen card into one price", () => {
    // The v4 design example: Best Buy $199, Rakuten 1%, Freedom Unlimited 1.5%.
    const s = stackOffer(
      { title: "Bose QuietComfort Headphones", storeName: "Best Buy", price: 199, url: "" },
      ["chase-freedom-unlimited"],
    );
    expect(s.rakuten.pct).toBe(1);
    expect(s.rakuten.dollars).toBe(1.99);
    expect(s.card?.card.id).toBe("chase-freedom-unlimited");
    expect(s.card?.dollars).toBe(2.99);
    expect(s.finalPrice).toBe(194.02);
  });

  it("treats unknown stores as online retail with no Rakuten", () => {
    const s = stackOffer({ title: "x", storeName: "Some Shop", price: 100, url: "" }, ["citi-double-cash"]);
    expect(s.store).toBeNull();
    expect(s.rakuten.dollars).toBe(0);
    expect(s.finalPrice).toBe(98);
  });
});

describe("bestCard", () => {
  it("uses a plain 2% card when the visitor has picked none", () => {
    const pick = bestCard(100, "amazon");
    expect(pick?.card.generic).toBe(true);
    expect(pick?.dollars).toBe(2);
  });
  it("picks Prime Visa at Amazon from the visitor's cards", () => {
    expect(bestCard(100, "amazon", ["chase-prime-visa", "citi-double-cash"])?.card.id).toBe("chase-prime-visa");
  });
  it("only picks from the visitor's cards when given", () => {
    expect(bestCard(100, "amazon", ["citi-double-cash", "cap1-quicksilver"])?.card.id).toBe("citi-double-cash");
  });
});

describe("rankOffers", () => {
  it("sorts by real price and drops bad prices", () => {
    const ranked = rankOffers([
      { title: "a", storeName: "Apple", price: 249, url: "" },
      { title: "a", storeName: "Best Buy", price: 199, url: "" },
      { title: "a", storeName: "Nowhere", price: 0, url: "" },
    ]);
    expect(ranked.map((r) => r.offer.storeName)).toEqual(["Best Buy", "Apple"]);
  });
});

describe("AI number guardrail", () => {
  const s = stackOffer({ title: "AirPods", storeName: "Best Buy", price: 199, url: "" }, ["chase-freedom-unlimited"]);
  it("accepts text that only uses our numbers", () => {
    expect(usesOnlyKnownNumbers(templateExplanation(s), s)).toBe(true);
  });
  it("rejects text with a made-up number", () => {
    expect(usesOnlyKnownNumbers("Save 5% and pay $180.00 today.", s)).toBe(false);
  });
});

describe("Rakuten product rules (terms read on rakuten.com, Dec 23, 2026)", () => {
  const pct = (storeName: string, title: string) => stackOffer({ title, storeName, price: 100, url: "" }).rakuten.pct;
  it.each([
    ["Best Buy", "Apple AirPods Pro 3", 0],
    ["Best Buy", "Bose QuietComfort Headphones", 1],
    ["Best Buy", "Spigen Case for iPhone 17", 1],
    ["Best Buy", "Nintendo Switch 2", 0],
    ["Best Buy", "Nintendo Switch 2 Pro Controller", 1],
    ["Target", "Apple AirPods Pro 3", 0],
    ["Target", "Ninja CREAMi Ice Cream Maker", 0],
    ["Target", "LEGO Star Wars X-Wing", 0],
    ["Target", "Stanley Quencher H2.0 40oz Tumbler", 1],
    ["Target", "CeraVe Moisturizing Cream", 1],
    ["Target", "Something we cannot place", 0],
    ["Apple", "AirPods Pro 3", 0],
    ["Apple", "iPhone 17 Pro 256GB", 0],
    ["Apple", "AirTag 4 pack", 2],
    ["Macy's", "Levi's 501 Original Fit Jeans", 7],
    ["Macy's", "Bose QuietComfort Headphones", 1.5],
    ["Kohl's", "Beats Studio Pro", 0],
    ["HP", "HP OMEN 16 Laptop", 1],
    ["Sam's Club", "Tide Pods Laundry Detergent", 0],
    ["adidas", "Samba OG Shoes", 2],
    ["The Home Depot", "Dyson V15 Detect", 0],
    ["CVS", "CVS Gift Card", 0],
  ])("%s, %s: %s%%", (store, title, want) => {
    expect(pct(store, title)).toBe(want);
  });
  it("gives a reason whenever a rate is cut to zero", () => {
    expect(stackOffer({ title: "AirPods Pro 3", storeName: "Best Buy", price: 249, url: "" }).rakuten.note).toMatch(/Apple products at Best Buy/);
  });
});

describe("cards a store takes", () => {
  it("never picks Amex or Discover at Costco", () => {
    const at = (cards: string[]) => stackOffer({ title: "x", storeName: "Costco", price: 100, url: "" }, cards).card;
    expect(at(["amex-blue-cash-everyday", "chase-freedom-unlimited"])?.card.id).toBe("chase-freedom-unlimited");
    expect(at(["amex-blue-cash-everyday", "discover-it"])).toBeNull();
  });
  it("pays the Costco card's 2% at Costco only", () => {
    const at = (storeName: string) => stackOffer({ title: "x", storeName, price: 100, url: "" }, ["costco-citi"]).card?.pct;
    expect(at("Costco")).toBe(2);
    expect(at("Sam's Club")).toBe(1);
  });
});

describe("checkStatus", () => {
  it("turns verified into estimate once the check is old", () => {
    expect(checkStatus("2026-12-23", 7, new Date("2026-12-29T12:00:00Z"))).toBe("verified");
    expect(checkStatus("2026-12-23", 7, new Date("2026-12-31T00:00:01Z"))).toBe("estimate");
  });
});

describe("spending caps", () => {
  const at = (price: number, card: string, storeName = "Best Buy") => stackOffer({ title: "Refrigerator", storeName, price, url: "" }, [card]).card!;
  it("pays the high rate only up to the cap", () => {
    expect(at(8000, "amex-blue-cash-everyday").dollars).toBe(200);
    expect(at(8000, "amex-blue-cash-everyday").pct).toBe(2.5);
    expect(at(8000, "amex-blue-cash-everyday").note).toBe("3% on the first $6,000, then 1%");
    expect(at(2000, "citi-custom-cash", "Home Depot").dollars).toBe(40);
  });
  it("leaves smaller purchases alone and lets an uncapped card win a big one", () => {
    expect(at(200, "amex-blue-cash-everyday").dollars).toBe(6);
    expect(bestCard(200, "online_retail", ["amex-blue-cash-everyday", "citi-double-cash"])!.card.id).toBe("amex-blue-cash-everyday");
    expect(bestCard(20000, "online_retail", ["amex-blue-cash-everyday", "citi-double-cash"])!.card.id).toBe("citi-double-cash");
  });
});

describe("cardAt", () => {
  const card = (id: string) => cards.find((c) => c.id === id)!;
  it("pays the same dollars the receipt shows when that card is picked", () => {
    const offer = { title: "x", storeName: "Amazon", price: 200, url: "" };
    const s = stackOffer(offer);
    expect(cardAt(s, card("chase-prime-visa"))?.dollars).toBe(10);
    expect(stackOffer(offer, ["chase-prime-visa"]).card?.dollars).toBe(10);
  });
  it("is null when the store does not take the card", () => {
    expect(cardAt(stackOffer({ title: "x", storeName: "Costco", price: 200, url: "" }), card("amex-blue-cash-everyday"))).toBeNull();
  });
});

describe("resultKey", () => {
  const offer = { title: "x", storeName: "Best Buy", price: 199, url: "" };
  it("stays the same when a new card does not change the answer", () => {
    expect(resultKey(stackOffer(offer, ["citi-double-cash"]))).toBe(resultKey(stackOffer(offer, ["citi-double-cash", "cap1-quicksilver"])));
  });
  it("changes with the winning card", () => {
    expect(resultKey(stackOffer(offer, ["citi-double-cash"]))).not.toBe(resultKey(stackOffer(offer, ["cap1-quicksilver"])));
  });
});
