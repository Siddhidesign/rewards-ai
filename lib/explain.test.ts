import { describe, expect, it } from "vitest";
import { checkNumbers, noteProblem, templateExplanation } from "@/lib/explain";
import { stackOffer } from "@/lib/stack";

const s = stackOffer({ title: "Sony WH-1000XM5", storeName: "Best Buy", price: 398, url: "" }, ["citi-double-cash"]);

describe("AI notes (the first two are based on real Haiku answers, Dec 23)", () => {
  it("rejects a note that corrects itself", () => {
    const t =
      "Open Rakuten, buy at Best Buy for $398.00, then pay with your Citi Double Cash to reach $386.06.\n\nWait, I need to check my numbers against the rules. Corrected version below.\n\nBuy at Best Buy for 398.00.";
    expect(noteProblem(t, s)).toBe("The AI showed its drafts");
    expect(noteProblem(t.replaceAll("\n", " "), s)).toBe("The AI showed its drafts");
  });
  it("rejects a note that sets the card against Rakuten, or forgets Rakuten", () => {
    const beats =
      "Pay $398.00 at Best Buy with an Any 2% cash back card to get back $7.96, for a final price of $386.06. That beats the 1% Rakuten offer, which would return only $3.98.";
    expect(noteProblem(beats, s)).toContain("Rakuten");
    expect(noteProblem("Pay with Citi Double Cash for 2% back. It comes to $386.06.", s)).toContain("Rakuten");
  });
  it("rejects a note with no final price, or a long one", () => {
    expect(noteProblem("Open Best Buy through Rakuten.", s)).toContain("final price");
    expect(noteProblem(`Open Rakuten. $386.06 ${"and so on ".repeat(30)}`, s)).toContain("too long");
  });
  it("keeps a good note and our own template", () => {
    const good = "Open Best Buy through Rakuten for 1% back, then pay with Citi Double Cash for another 2%. That takes $398.00 down to $386.06.";
    expect(noteProblem(good, s)).toBeNull();
    expect(noteProblem(templateExplanation(s), s)).toBeNull();
  });
  it("rejects Rakuten where it pays nothing, and rankings the AI cannot know (real Haiku answers, Dec 23)", () => {
    const target = stackOffer({ title: "Sony WH-1000XM5 Headphones", storeName: "Target", price: 399.99, url: "" }, ["citi-double-cash"]);
    expect(target.rakuten.dollars).toBe(0);
    const viaRakuten = "Open Target through Rakuten, then pay with your Citi Double Cash card to reach a final price of $391.99.";
    expect(noteProblem(viaRakuten, target)).toContain("Rakuten");
    const ranked = "Pay with your Citi Double Cash card to earn $8.00, which brings it to $391.99. This card gives you the lowest final price at this store.";
    expect(noteProblem(ranked, target)).toContain("did not check");
    expect(noteProblem("Pay with your Citi Double Cash card at Target to earn 2% back, for a final price of $391.99.", target)).toBeNull();
    expect(noteProblem(templateExplanation(target), target)).toBeNull();
  });
  it("checks prices written without a dollar sign", () => {
    expect(checkNumbers("Pay 398.00 and end at 350.00.", s)).toEqual({ checked: 2, invented: ["350.00"] });
  });
});
