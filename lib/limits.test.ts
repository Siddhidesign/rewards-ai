import { describe, expect, it } from "vitest";
import { isQuotaResponse, isRecent, LimitError, markLookedUp, normalizeQuery, takeAiNote, takeVisitorLookup } from "./limits";

describe("limits", () => {
  it("normalises queries so case and spacing share one lookup", () => {
    expect(normalizeQuery("  AirPods   Pro ")).toBe("airpods pro");
    expect(normalizeQuery("Dyson V15!")).toBe("dyson v15");
  });
  it("treats a recently looked-up query as free", () => {
    markLookedUp("Sony WH-1000XM5", 1000);
    expect(isRecent("sony  wh-1000xm5", 2000)).toBe(true);
    expect(isRecent("sony wh-1000xm5", 1000 + 7 * 3600e3)).toBe(false);
  });
  it("caps new lookups per visitor per day, then resets the next day", () => {
    const day = 86400e3 * 100;
    for (let i = 0; i < 5; i++) takeVisitorLookup("1.2.3.4", day);
    expect(() => takeVisitorLookup("1.2.3.4", day)).toThrow(LimitError);
    expect(() => takeVisitorLookup("5.6.7.8", day)).not.toThrow();
    expect(() => takeVisitorLookup("1.2.3.4", day + 86400e3)).not.toThrow();
  });
  it("caps AI notes per visitor", () => {
    let ok = 0;
    for (let i = 0; i < 50; i++) if (takeAiNote("9.9.9.9", 0)) ok++;
    expect(ok).toBe(40);
  });
  it("recognises SerpApi's out-of-searches answer", () => {
    expect(isQuotaResponse(429, "")).toBe(true);
    expect(isQuotaResponse(200, '{"error":"Your account has run out of searches."}')).toBe(true);
    expect(isQuotaResponse(500, "Internal error")).toBe(false);
  });
});
