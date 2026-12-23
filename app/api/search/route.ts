import { NextResponse } from "next/server";
import { demoAmbiguity, demoOffers, DEMO_EXAMPLES } from "@/lib/demo";
import { mergeStores, pickProduct, queryFromLink } from "@/lib/match";
import { liveOffers, productStores } from "@/lib/prices";
import { buildResponse } from "@/lib/respond";
import type { Offer } from "@/lib/types";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const typed = (params.get("q") ?? "").trim().slice(0, 300);
  const cardIds = (params.get("cards") ?? "").split(",").filter(Boolean);
  if (!typed) return NextResponse.json({ error: "Type a product to search." }, { status: 400 });

  // A link only works when its address names the product.
  const fromLink = queryFromLink(typed);
  if (fromLink === null)
    return NextResponse.json({ error: "We can't read that link yet. Type the product name instead.", code: "link" }, { status: 422 });
  const query = (fromLink ?? typed).slice(0, 120);

  const key = process.env.SERPAPI_KEY;
  let offers: Offer[];
  let alternatives: string[] | undefined;
  let missing: string[] | undefined;
  let fetchedAt = new Date();
  try {
    if (key) {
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
        offers = mergeStores(picked, await productStores(token, key).catch(() => []));
      }
      if (!offers.length) {
        // No store list (or none we know): fall back to the search's own rows from stores we know.
        picked = pickProduct(query, live.rows);
        offers = picked.offers;
      }
      alternatives = picked.alternatives;
      missing = picked.missing;
      fetchedAt = live.fetchedAt;
    } else {
      offers = demoOffers(query);
    }
  } catch {
    return NextResponse.json(
      { error: "The price source did not answer, so we have no prices to show. Nothing was guessed.", code: "prices_down" },
      { status: 502 },
    );
  }

  const body = buildResponse({
    query,
    offers,
    cardIds,
    mode: key ? "live" : "demo",
    fetchedAt,
    priceSourceName: key ? "Google Shopping (via SerpApi)" : "Sample prices",
    didYouMean: key ? undefined : demoAmbiguity(query),
    alternatives,
    message: offers.length
      ? missing && `Closest match. No store we know lists "${missing.join(" ")}" for this, so check the size or model before you buy.`
      : demoAmbiguity(query) ? undefined : key
      ? "No store we know sells this new under that name. Try the full product name."
      : `The demo has sample prices for ${DEMO_EXAMPLES.join(", ")}.`,
  });
  return NextResponse.json(body);
}
