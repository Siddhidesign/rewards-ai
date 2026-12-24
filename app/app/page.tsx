import type { Metadata } from "next";
import { cards, POPULAR_CARD_IDS } from "@/data/cards";
import { DEMO_EXAMPLES } from "@/lib/demo";
import SearchApp from "../search-app";

export const metadata: Metadata = { title: "Find the real price | Rewards" };

/** Marks a visit that already carries a search, before the first paint, so the intro never shows and then jumps away. */
const SEARCHING = `if(new URLSearchParams(location.search).get("q"))document.documentElement.dataset.q=""`;

export default function AppPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEARCHING }} />
      <SearchApp cards={cards} popularCardIds={POPULAR_CARD_IDS} examples={DEMO_EXAMPLES} />
    </>
  );
}
