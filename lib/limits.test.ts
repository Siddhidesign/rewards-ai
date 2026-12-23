import { describe, expect, it } from "vitest";
import { heldBack } from "@/lib/limits";

describe("heldBack", () => {
  const now = Date.parse("2026-12-23T12:00:00Z");
  it("keeps half an even share for each day left", () => {
    expect(heldBack({ left: 223, perMonth: 250, renews: "2027-01-23" }, now)).toBe(125);
    expect(heldBack({ left: 60, perMonth: 250, renews: "2027-01-02" }, now)).toBe(37);
  });
  it("keeps nothing on the last day or when the plan does not say", () => {
    expect(heldBack({ left: 5, perMonth: 250, renews: "2026-12-24" }, now)).toBe(0);
    expect(heldBack({ left: 5 }, now)).toBe(0);
  });
});
