import { NextResponse } from "next/server";
import { demoAmbiguity, demoOffers, DEMO_EXAMPLES } from "@/lib/demo";
import { mergeStores, pickProduct, queryFromLink } from "@/lib/match";
import { liveOffers, productStores } from "@/lib/prices";
import { buildResponse } from "@/lib/respond";
import { signOffer } from "@/lib/sign";
import type { Offer } from "@/lib/types";
import { assertQuota, isRecent, LimitError, markLookedUp, takeVisitorLookup, visitorIp } from "@/lib/limits";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const typed = (params.get("q") ?? "").trim().slice(0, 300);
  if (!typed) return NextResponse.json({ error: "Type a product to search." }, { status: 400 });

  // A link only works when its address names the product.
  const fromLink = queryFromLink(typed);
  if (fromLink === null)
    return NextResponse.json({ error: "We can't read that link yet. Type the product name instead.", code: "link" }, { status: 422 });
  const query = (fromLink ?? typed).slice(0, 120);

  const key = process.env.SERPAPI_KEY;
  // The live site never falls back to sample prices: without a key it says live prices are off.
  if (!key && process.env.VERCEL_ENV === "production")
    return NextResponse.json(
      { error: "Live prices are switched off right now, so there is nothing to show. Nothing was guessed.", code: "no_prices" },
      { status: 503 },
    );
  let offers: Offer[];
  let alternatives: string[] | undefined;
  let missing: string[] | undefined;
  let fetchedAt = new Date();
  let storesFailed = false;
  try {
    if (key) {
      // A query looked up in the last few hours is served from cache: free, and never counted against anyone.
      if (!isRecent(query)) {
        await assertQuota(key);
        takeVisitorLookup(visitorIp(req));
      }
      const live = await liveOffers(query, key);
      // Name the product from the most relevant listing, then ask for every store selling it.
      // If the first product page lists no store we know, try the next-best product once.
      let picked = pickProduct(query, live.rows, { anyStoreAnchor: true });
      offers = [];
      const tried: string[] = [];
      for (let i = 0; i < 2 && !offers.length; i++) {
        if (i > 0) picked = pickProduct(query, live.rows, { anyStoreAnchor: true, skipTokens: tried });
        const token = picked.anchor?.pageToken;
        if (!token) break;
        tried.push(token);
        offers = mergeStores(picked, await productStores(token, key).catch((e) => {
          console.warn("Store list failed", e instanceof Error ? e.message : e);
          storesFailed = true;
          return [];
        }));
      }
      if (!offers.length) {
        // No store list (or none we know): fall back to the search's own rows from stores we know.
        picked = pickProduct(query, live.rows);
        offers = picked.offers;
      }
      alternatives = picked.alternatives;
      missing = picked.missing;
      fetchedAt = live.fetchedAt;
      markLookedUp(query);
    } else {
      offers = demoOffers(query);
    }
  } catch (e) {
    if (e instanceof LimitError) {
      console.warn(`Price lookup stopped: ${e.code}`);
      return NextResponse.json({ error: e.message, code: e.code }, { status: 429, headers: { "cache-control": "no-store" } });
    }
    console.error("Price lookup failed", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { error: "The price source did not answer, so we have no prices to show. Nothing was guessed.", code: "prices_down" },
      { status: 502 },
    );
  }

  const body = buildResponse({
    query,
    offers: offers.map((o) => ({ ...o, sig: signOffer(o) })),
    mode: key ? "live" : "demo",
    fetchedAt,
    priceSourceName: key ? "Google Shopping (via SerpApi)" : "Sample prices",
    didYouMean: key ? undefined : demoAmbiguity(query),
    alternatives,
    message: offers.length
      ? storesFailed
        ? "The full store list did not answer, so other stores may be cheaper. Try again in a few minutes."
        : missing && `Closest match. No store we know lists "${missing.join(" ")}" for this, so check the size or model before you buy.`
      : demoAmbiguity(query) ? undefined : key
      ? "No store we know sells this new under that name. Try the full product name."
      : `The demo has sample prices for ${DEMO_EXAMPLES.join(", ")}.`,
  });
  // Live answers can be reused by Vercel's edge cache for an hour, so repeat searches skip the function entirely.
  return NextResponse.json(body, {
    headers: { "cache-control": key && !storesFailed ? "public, s-maxage=3600, stale-while-revalidate=18000" : "no-store" },
  });
}
