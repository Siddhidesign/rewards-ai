"use client";

import RewardsApp, { type Api } from "@/components/RewardsApp";
import type { Card, SearchResponse } from "@/lib/types";

/** Talks to the site's own API routes, which hold the price and Claude keys. */
const api: Api = {
  async search(q) {
    const res = await fetch(`/api/search?${new URLSearchParams({ q })}`);
    const body = await res.json();
    if (!res.ok) throw Object.assign(new Error(body.error ?? "Something went wrong."), { code: body.code as string | undefined });
    return body as SearchResponse;
  },
  async explain(s) {
    const res = await fetch("/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ offer: { ...s.offer, url: "", image: undefined }, cardId: s.card?.card.generic ? undefined : s.card?.card.id }),
    });
    return res.json();
  },
};

export default function SearchApp(props: { cards: Card[]; popularCardIds: string[]; examples: string[] }) {
  return <RewardsApp api={api} {...props} />;
}
