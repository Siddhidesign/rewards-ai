import { useState } from "react";
import { createRoot } from "react-dom/client";
import RewardsApp, { type Api } from "@/components/RewardsApp";
import Marketing from "@/components/Marketing";
import { cards, POPULAR_CARD_IDS } from "@/data/cards";
import { demoAmbiguity, demoOffers, DEMO_EXAMPLES } from "@/lib/demo";
import { templateExplanation } from "@/lib/explain";
import { buildResponse } from "@/lib/respond";

/**
 * Static preview: same UI and math as the site, sample prices only, no server.
 * A preview-only switcher forces each state (loading, failures, guardrails) so they can be reviewed.
 */
type Scenario = "normal" | "slow" | "down" | "stale" | "ai-bad";
let scenario: Scenario = "normal";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const api: Api = {
  async search(q) {
    await wait(scenario === "slow" ? 60000 : 450);
    if (scenario === "down") throw new Error("The price source did not answer, so we have no prices to show. Nothing was guessed.");
    const fetchedAt = new Date(Date.now() - (scenario === "stale" ? 7 * 3600e3 : 4 * 60e3));
    return buildResponse({
      query: q,
      offers: demoOffers(q),
      mode: "demo",
      fetchedAt,
      priceSourceName: "Sample prices (Google Shopping on the live site)",
      didYouMean: demoAmbiguity(q),
      message: demoOffers(q).length ? undefined : `This preview has sample prices for: ${[...DEMO_EXAMPLES, "Sony WH-1000XM5"].join(", ")}. The live site searches any product.`,
    });
  },
  async explain(s) {
    await wait(900);
    if (scenario === "ai-bad")
      return { text: templateExplanation(s), source: "template", check: { checked: 3, invented: ["$180.00"], reason: "The AI used a number that is not in our data" } };
    return { text: templateExplanation(s), source: "ai", check: { checked: 3, invented: [] } };
  },
};

const STATES: { id: string; label: string; q: string; sc: Scenario }[] = [
  { id: "a", label: "Normal", q: "AirPods Pro", sc: "normal" },
  { id: "b", label: "Loading", q: "Dyson V15", sc: "slow" },
  { id: "c", label: "Unclear product", q: "iPhone", sc: "normal" },
  { id: "d", label: "Nothing found", q: "Purple llama lamp", sc: "normal" },
  { id: "e", label: "Price source down", q: "MacBook Air", sc: "down" },
  { id: "f", label: "Old prices", q: "Dyson V15", sc: "stale" },
  { id: "g", label: "AI note rejected", q: "MacBook Air", sc: "ai-bad" },
  { id: "h", label: "Store not in data", q: "Sony WH-1000XM5", sc: "normal" },
];

function Switcher() {
  const [on, setOn] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className={`pv${open ? "" : " shut"}`}>
      <button className="pv-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <b>Preview only</b> <span>See every state</span>
      </button>
      {open && (
        <div className="pv-list">
          {STATES.map((s) => (
            <button
              key={s.id}
              className={on === s.id ? "on" : ""}
              onClick={() => {
                setOn(s.id);
                scenario = s.sc;
                window.dispatchEvent(new CustomEvent("rewards:search", { detail: s.q }));
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The search typed on another preview page, once. */
function handedOver(): string | undefined {
  try {
    const q = sessionStorage.getItem("preview.q");
    sessionStorage.removeItem("preview.q");
    return q || undefined;
  } catch {
    return undefined;
  }
}
const FIRST_SEARCH = new URLSearchParams(location.search).get("q") || handedOver();

/* The live site has two pages, / and /app. The preview swaps between them in place. */
function Site() {
  // The home page is static HTML (public/home). The preview opens straight on the tool, reading ?q= like /app does.
  const q0 = FIRST_SEARCH;
  const [view, setView] = useState<{ page: "home" | "app"; q?: string; n: number }>({ page: "app", q: q0, n: 0 });
  const goto = (page: "home" | "app", q?: string) => {
    scenario = "normal";
    setView((v) => ({ page, q, n: v.n + 1 }));
    window.scrollTo(0, 0);
  };
  return view.page === "home" ? (
    <Marketing onStart={(q) => goto("app", q || undefined)} />
  ) : (
    <>
      <RewardsApp key={view.n} api={api} cards={cards} popularCardIds={POPULAR_CARD_IDS} examples={DEMO_EXAMPLES} initialQuery={view.q} onHome={() => { location.href = "index.html"; }} />
      <Switcher />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Site />);
