import { createHmac, timingSafeEqual } from "node:crypto";
import type { Offer } from "@/lib/types";

/**
 * Marks an offer as found by this site. The browser sends the offer back when it wants an AI note, and
 * without this mark anyone could send their own text to the AI at our cost.
 */
export function signOffer(o: Offer): string | undefined {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return undefined;
  return createHmac("sha256", `offer:${key}`).update(JSON.stringify([o.title, o.storeName, o.price, o.listPrice ?? null])).digest("base64url");
}

export function isOurOffer(o: Offer): boolean {
  const want = signOffer(o);
  if (!want || typeof o.sig !== "string") return false;
  const a = Buffer.from(want);
  const b = Buffer.from(o.sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
