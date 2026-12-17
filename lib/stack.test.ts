import { describe, expect, it } from "vitest";
import { bestCard, rankOffers, stackOffer } from "@/lib/stack";
import { templateExplanation, usesOnlyKnownNumbers } from "@/lib/explain";

describe("stackOffer", () => {
  it("stacks store price, Rakuten and the chosen card into one price", () => {
    // The v4 design example: Best Buy $199, Rakuten 1% (seed), Freedom Unlimited 1.5%.
    const s = stackOffer(
      { title: "AirPods Pro 2", storeName: "Best Buy", price: 199, url: "" },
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
