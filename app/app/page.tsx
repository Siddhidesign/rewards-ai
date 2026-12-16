import type { Metadata } from "next";
import { cards, POPULAR_CARD_IDS } from "@/data/cards";
import { DEMO_EXAMPLES } from "@/lib/demo";
import SearchApp from "../search-app";

export const metadata: Metadata = { title: "Find the real price | Rewards" };

export default function AppPage() {
  return <SearchApp cards={cards} popularCardIds={POPULAR_CARD_IDS} examples={DEMO_EXAMPLES} />;
}
