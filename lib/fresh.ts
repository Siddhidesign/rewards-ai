import type { Confidence } from "@/lib/types";

const DAY = 24 * 60 * 60 * 1000;

/** A hand check counts as verified only for a while; after that the same number is an estimate. */
export function checkStatus(checked: string, freshDays: number, now: Date = new Date()): Confidence {
  const age = now.getTime() - Date.parse(`${checked}T00:00:00Z`);
  return age <= freshDays * DAY ? "verified" : "estimate";
}

/** "2026-12-23" as "checked Dec 23, 2026". */
export function checkedOn(checked: string): string {
  const d = new Date(`${checked}T00:00:00Z`);
  return `checked ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
}
