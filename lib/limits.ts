/**
 * Keeps the free SerpApi plan (250 searches a month, 2 per product lookup) from running dry.
 *
 * Three layers:
 * 1. Same query, same answer: queries are normalised so "AirPods Pro" and "airpods  pro" share one cached lookup,
 *    and recently looked-up queries never count against a visitor.
 * 2. Per visitor: each IP gets a few new lookups a day. Kept in memory, so it is best effort on serverless
 *    (a cold start resets it); the monthly guard below is the hard stop.
 * 3. Whole site: before a new lookup we ask SerpApi how many searches are left (that call is free, and every
 *    server gets the same answer) and stop when there is not enough for a lookup, or when today would eat into
 *    the searches kept back for the rest of the month.
 */

export class LimitError extends Error {
  constructor(public code: "visitor_limit" | "daily_limit" | "quota", message: string) {
    super(message);
  }
}

export const SEARCHES_PER_LOOKUP = 3; // search + product page, plus one retry of the next product page
const PER_VISITOR_PER_DAY = Number(process.env.SEARCHES_PER_VISITOR_PER_DAY) || 5;
const RESERVE = Number(process.env.SERPAPI_RESERVE) || 0;
const DAY = 24 * 60 * 60 * 1000;
const RECENT_MS = 6 * 60 * 60 * 1000; // matches the 6 hour fetch cache in lib/prices.ts

export const QUOTA_MESSAGE =
  "We've used this month's free live price checks. Live prices come back when the monthly limit resets. Nothing was guessed.";
export const DAILY_MESSAGE =
  "Today's live price checks are used up, so some are left for the rest of the month. New ones open tomorrow. Products checked in the last few hours still work.";
export const VISITOR_MESSAGE =
  "You've checked a lot of new products today. To keep live prices free for everyone, try again tomorrow. Products already checked today still work.";

/** Lowercase, single spaces, no surrounding punctuation. Used as the cache key for price lookups. */
export function normalizeQuery(q: string): string {
  return q.toLowerCase().replace(/\s+/g, " ").replace(/^[^a-z0-9]+|[^a-z0-9+"]+$/g, "").trim();
}

const recent = new Map<string, number>(); // normalised query -> time looked up
const visitors = new Map<string, { day: number; count: number }>();

function prune(now: number) {
  if (recent.size > 2000) for (const [k, t] of recent) if (now - t > RECENT_MS) recent.delete(k);
  if (visitors.size > 5000) for (const [k, v] of visitors) if (v.day !== Math.floor(now / DAY)) visitors.delete(k);
}

/** True when this query was looked up recently, so the answer comes from cache and costs nothing. */
export function isRecent(query: string, now = Date.now()): boolean {
  const t = recent.get(normalizeQuery(query));
  return t !== undefined && now - t < RECENT_MS;
}

export function markLookedUp(query: string, now = Date.now()) {
  recent.set(normalizeQuery(query), now);
  prune(now);
}

/** Throws LimitError when this visitor has used today's new lookups. Counts one lookup when it allows it. */
export function takeVisitorLookup(ip: string, now = Date.now()) {
  const day = Math.floor(now / DAY);
  const v = visitors.get(ip);
  const count = v && v.day === day ? v.count : 0;
  if (count >= PER_VISITOR_PER_DAY) throw new LimitError("visitor_limit", VISITOR_MESSAGE);
  visitors.set(ip, { day, count: count + 1 });
}

export interface Plan { left: number; perMonth?: number; renews?: string }

/** Searches left on the SerpApi plan, or null when the account endpoint did not answer. Free to call. */
export async function planStatus(apiKey: string): Promise<Plan | null> {
  try {
    const url = new URL("https://serpapi.com/account.json");
    url.searchParams.set("api_key", apiKey);
    const res = await fetch(url, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const a = (await res.json()) as { total_searches_left?: number; plan_searches_left?: number; searches_per_month?: number; plan_renewal_date?: string };
    const left = a.total_searches_left ?? a.plan_searches_left;
    return typeof left === "number" ? { left, perMonth: a.searches_per_month, renews: a.plan_renewal_date } : null;
  } catch {
    return null;
  }
}

/**
 * Searches to keep for the days after today: half of an even share each. A busy day can still spend
 * well over its share, but it cannot empty the month.
 */
export function heldBack(plan: Plan, now = Date.now()): number {
  if (!plan.perMonth || !plan.renews) return 0;
  const days = Math.floor((Date.parse(plan.renews) - now) / DAY);
  return days > 0 ? Math.floor((plan.perMonth * Math.min(days, 30)) / 30 / 2) : 0;
}

/** Throws LimitError when the plan cannot pay for one more lookup, or today has had its share. */
export async function assertQuota(apiKey: string) {
  const plan = await planStatus(apiKey);
  if (!plan) return;
  if (plan.left < SEARCHES_PER_LOOKUP + RESERVE) throw new LimitError("quota", QUOTA_MESSAGE);
  if (plan.left - SEARCHES_PER_LOOKUP < heldBack(plan)) throw new LimitError("daily_limit", DAILY_MESSAGE);
}

/** SerpApi answers 429, or an error naming the limit, when the plan is used up. */
export function isQuotaResponse(status: number, body: string): boolean {
  return status === 429 || /run out of searches|searches? (?:limit|left)|plan.*(?:limit|exceeded)/i.test(body);
}

const aiNotes = new Map<string, { day: number; count: number }>();
const AI_NOTES_PER_VISITOR_PER_DAY = Number(process.env.AI_NOTES_PER_VISITOR_PER_DAY) || 40;
/** Notes one server writes in a day for everyone together. */
const AI_NOTES_PER_DAY = Number(process.env.AI_NOTES_PER_DAY) || 300;
let aiToday = { day: 0, count: 0 };

/** False once a visitor has had today's AI notes; they then get the plain template note instead. Best effort, like above. */
export function takeAiNote(ip: string, now = Date.now()): boolean {
  const day = Math.floor(now / DAY);
  const v = aiNotes.get(ip);
  const count = v && v.day === day ? v.count : 0;
  if (aiToday.day !== day) aiToday = { day, count: 0 };
  if (count >= AI_NOTES_PER_VISITOR_PER_DAY || aiToday.count >= AI_NOTES_PER_DAY) return false;
  aiToday.count++;
  aiNotes.set(ip, { day, count: count + 1 });
  if (aiNotes.size > 5000) for (const [k, x] of aiNotes) if (x.day !== day) aiNotes.delete(k);
  return true;
}

/** First address in x-forwarded-for (set by Vercel), so each visitor has their own daily allowance. */
export function visitorIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}
