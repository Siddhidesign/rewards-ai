import { NextResponse } from "next/server";
import { CARDS_AS_OF } from "@/data/cards";
import { RAKUTEN_AS_OF } from "@/data/stores";
import { demoOffers, DEMO_EXAMPLES } from "@/lib/demo";
import { liveOffers } from "@/lib/prices";
import { rankOffers } from "@/lib/stack";
import type { Offer, SearchResponse } from "@/lib/types";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const query = (params.get("q") ?? "").trim().slice(0, 120);
  const cardIds = (params.get("cards") ?? "").split(",").filter(Boolean);
  if (!query) return NextResponse.json({ error: "Type a product to search." }, { status: 400 });

  const key = process.env.SERPAPI_KEY;
  const mode: SearchResponse["mode"] = key ? "live" : "demo";
  let message: string | undefined;

  let offers: Offer[];
  try {
    offers = key ? await liveOffers(query, key) : demoOffers(query);
  } catch {
    return NextResponse.json({ error: "We could not reach the price source. Try again in a minute." }, { status: 502 });
  }

  if (!offers.length) {
    message =
      mode === "demo"
        ? `Demo mode has sample prices for: ${DEMO_EXAMPLES.join(", ")}.`
        : "No store prices found. Try the product's full name.";
  }

  const body: SearchResponse = {
    query,
    mode,
    results: rankOffers(offers, cardIds),
    dataAsOf: `Cards: ${CARDS_AS_OF}. Rakuten: ${RAKUTEN_AS_OF}.`,
    message,
  };
  return NextResponse.json(body);
}
