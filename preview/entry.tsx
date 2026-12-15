import { createRoot } from "react-dom/client";
import RewardsApp, { type Api } from "@/components/RewardsApp";
import { cards, CARDS_AS_OF, POPULAR_CARD_IDS } from "@/data/cards";
import { RAKUTEN_AS_OF } from "@/data/stores";
import { demoOffers, DEMO_EXAMPLES } from "@/lib/demo";
import { templateExplanation } from "@/lib/explain";
import { rankOffers } from "@/lib/stack";

/** Static preview: same UI and math as the site, sample prices only, no server. */
const api: Api = {
  async search(q, cardIds) {
    await new Promise((r) => setTimeout(r, 450));
    const offers = demoOffers(q);
    return {
      query: q,
      mode: "demo",
      results: rankOffers(offers, cardIds),
      dataAsOf: `Cards: ${CARDS_AS_OF}. Rakuten: ${RAKUTEN_AS_OF}.`,
      message: offers.length ? undefined : `The preview has sample prices for: ${DEMO_EXAMPLES.join(", ")}.`,
    };
  },
  async explain(s) {
    return { text: templateExplanation(s), source: "template" };
  },
};

createRoot(document.getElementById("root")!).render(
  <RewardsApp api={api} cards={cards} popularCardIds={POPULAR_CARD_IDS} examples={DEMO_EXAMPLES} />,
);
