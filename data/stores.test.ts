import { describe, expect, it } from "vitest";
import { RAKUTEN_CHECKED, rakutenRate, stores, storeTerms } from "@/data/stores";
import { rankCards } from "@/lib/stack";

const get = (id: string) => stores.find((s) => s.id === id)!;

describe("storeTerms", () => {
  it("lists what earns nothing next to the store rate", () => {
    const t = storeTerms(get("bestbuy"));
    expect(t.pct).toBe(1);
    expect(t.someOnly).toBe(false);
    expect(t.nothing).toContain("Apple products");
    expect(t.nothing).toContain("gift cards");
  });

  it("says when only some products earn", () => {
    const t = storeTerms(get("target"));
    expect(t.someOnly).toBe(true);
    expect(t.rates.length).toBeGreaterThan(0);
  });

  it("reads a boost once and drops it from the note", () => {
    const t = storeTerms(get("macys"));
    expect(t).toMatchObject({ pct: 7, was: 2 });
    expect(t.note).not.toMatch(/Boosted/);
  });

  it("catches every boost note, so a reworded one cannot be missed", () => {
    for (const s of stores) if (/^boosted/i.test(s.rakutenNote ?? "")) expect(storeTerms(s).was, s.name).toBeGreaterThan(0);
  });

  it("claims nothing for stores Rakuten does not pay", () => {
    expect(storeTerms(get("amazon"))).toEqual({ pct: 0, someOnly: false, rates: [], nothing: [] });
  });
});

describe("rankCards", () => {
  it("leaves out cards the store refuses", () => {
    const issuers = rankCards("costco", get("costco").refuses).map((c) => c.card.issuer);
    expect(issuers).not.toContain("American Express");
    expect(issuers).not.toContain("Discover");
  });

  it("shows an unconfirmed card only to someone who owns it", () => {
    const has = (owned: string[]) => rankCards("drugstore", [], owned).some((c) => c.card.id === "citi-custom-cash");
    expect(has([])).toBe(false);
    expect(has(["citi-custom-cash"])).toBe(true);
  });
});

describe("boosted rates", () => {
  const old = new Date(Date.parse(RAKUTEN_CHECKED) + 9 * 864e5);
  const now = new Date(Date.parse(RAKUTEN_CHECKED) + 864e5);
  it("fall back to the usual rate once the check is old", () => {
    expect(rakutenRate(get("macys"), "Coat", now).pct).toBe(7);
    expect(rakutenRate(get("macys"), "Coat", old).pct).toBe(2);
    expect(rakutenRate(get("macys"), "Coat", old).note).toContain("usual 2%");
    expect(storeTerms(get("macys"), old)).toMatchObject({ pct: 2, was: undefined });
  });
  it("read Macs, watches and TVs correctly", () => {
    expect(rakutenRate(get("apple"), "Apple Watch Series 11 with Sport Band", now).pct).toBe(0);
    expect(rakutenRate(get("macys"), "Samsung 65\" Class QLED 4K", now).pct).toBe(1.5);
  });
});
