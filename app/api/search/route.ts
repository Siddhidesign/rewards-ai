import { NextResponse } from "next/server";
import { demoAmbiguity, demoOffers, DEMO_EXAMPLES } from "@/lib/demo";
import { liveOffers } from "@/lib/prices";
import { buildResponse } from "@/lib/respond";
import type { Offer } from "@/lib/types";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, 120);
  const cardIds = (params.get("cards") ?? "").split(",").filter(Boolean);
  if (!query) return NextResponse.json({ error: "Type a product to search." }, { status: 400 });

  const key = process.env.SERPAPI_KEY;
  let offers: Offer[];
  let fetchedAt = new Date();
  try {
    if (key) {
      const live = await liveOffers(query, key);
      offers = live.offers;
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
    message: offers.length || demoAmbiguity(query) ? undefined : key
      ? "No store sells this under that name. Try the full product name or paste a product link."
      : `The demo has sample prices for ${DEMO_EXAMPLES.join(", ")}.`,
  });
  return NextResponse.json(body);
}
