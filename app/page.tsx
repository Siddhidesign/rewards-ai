import { cards, POPULAR_CARD_IDS } from "@/data/cards";
import { DEMO_EXAMPLES } from "@/lib/demo";
import SearchApp from "./search-app";

export default function Home() {
  return <SearchApp cards={cards} popularCardIds={POPULAR_CARD_IDS} examples={DEMO_EXAMPLES} />;
}
