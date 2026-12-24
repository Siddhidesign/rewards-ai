"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Card, Explanation, SearchResponse, StackedOffer } from "@/lib/types";
import { templateExplanation } from "@/lib/explain";
import { rankOffers, resultKey } from "@/lib/stack";
import { ChecksPanel, WorkingLog } from "./Checks";
import { CardPicker, ProductPhoto, StoreList, StoreStrip } from "./Compare";
import { Receipt } from "./Receipt";
import { DISCLAIMER, FooterLinks } from "./SiteFrame";
import { Check, Logo, money, reducedMotion, SearchIcon, timeAgo } from "./parts";

/** Titles for errors the server names with a code; anything else reads as the price source being down. */
const ERROR_TITLES: Record<string, string> = {
  link: "We can't read that link yet",
  quota: "Live prices are paused for this month",
  visitor_limit: "That's today's limit for new products",
  daily_limit: "Today's live price checks are used up",
  no_prices: "Live prices are off right now",
};

export interface Api {
  search(q: string): Promise<SearchResponse>;
  explain(s: StackedOffer): Promise<Explanation>;
}

interface Props {
  api: Api;
  cards: Card[];
  popularCardIds: string[];
  examples: string[];
  /** Runs this search on first load, e.g. from the marketing page. */
  initialQuery?: string;
  /** Where the logo goes: the marketing page. */
  onHome?: () => void;
}

const CARDS_KEY = "rewards.myCards";
/** v2 counts cash back and card rewards only. The first version also counted the store's own sale. */
const TALLY_KEY = "rewards.tally.v2";

interface Tally {
  found: number;
  smartBuys: number;
  queries: string[];
}

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

/** One line for screen readers when the receipt changes. */
function spoken(s: StackedOffer, best: StackedOffer) {
  const more = s.finalPrice - best.finalPrice;
  const rank = s === best ? "Lowest." : more >= 0.005 ? `${money(more)} more than ${best.offer.storeName}.` : `Same price as ${best.offer.storeName}.`;
  return `${s.offer.storeName}: ${money(s.offer.price)} at checkout, ${money(s.finalPrice)} after rewards. ${rank}`;
}

const smooth = (): ScrollBehavior => (reducedMotion() ? "auto" : "smooth");

export default function RewardsApp({ api, cards, popularCardIds, examples, initialQuery, onHome }: Props) {
  const [query, setQuery] = useState("");
  const [myCards, setMyCards] = useState<string[]>([]);
  const [tally, setTally] = useState<Tally>({ found: 0, smartBuys: 0, queries: [] });
  const [found, setFound] = useState<SearchResponse | null>(null);
  // Cards are matched to offers here, in the browser, so the list a visitor picks never leaves it.
  const data = useMemo(() => found && { ...found, results: rankOffers(found.results.map((r) => r.offer), myCards) }, [found, myCards]);
  /** The store the visitor tapped. Without one, the receipt shows the lowest. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [moved, setMoved] = useState<string | null>(null);
  const [say, setSay] = useState("");
  /** The AI writes one note per search, about one store and card. Every other receipt gets the plain note. */
  const [aiNote, setAiNote] = useState<{ about: string; note: Explanation | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [loading, setLoading] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  const searchNo = useRef(0);
  const tallyRef = useRef(tally);
  tallyRef.current = tally;

  useEffect(() => {
    const saved = load<unknown>(CARDS_KEY, []);
    if (Array.isArray(saved)) setMyCards(saved.filter((x): x is string => typeof x === "string"));
    setTally(load<Tally>(TALLY_KEY, { found: 0, smartBuys: 0, queries: [] }));
    const q = initialQuery ?? new URLSearchParams(window.location.search).get("q");
    if (q) void search(q, Array.isArray(saved) ? (saved as string[]) : []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function updateTally(next: Tally) {
    setTally(next);
    save(TALLY_KEY, next);
  }

  async function search(q: string, cardIds = myCards) {
    const term = q.trim();
    if (!term) return;
    setQuery(term);
    setLoading(term);
    setError(null);
    setAiNote(null);
    setChosen(null);
    setMoved(null);
    setSay("");
    const no = ++searchNo.current;
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: smooth(), block: "start" }));
    const started = Date.now();
    try {
      const body = await api.search(term);
      // Keep the working log up long enough to read; the first feedback is instant.
      const wait = Math.max(0, 1500 - (Date.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      if (no !== searchNo.current) return;
      setFound(body);
      const best = rankOffers(body.results.map((r) => r.offer), cardIds)[0];
      if (best) {
        const about = resultKey(best);
        setAiNote({ about, note: null });
        setSay(spoken(best, best));
        const show = (note: Explanation) => { if (no === searchNo.current) setAiNote({ about, note }); };
        api
          .explain(best)
          .then(show)
          .catch(() => show({ text: templateExplanation(best), source: "template", check: { checked: 0, invented: [], reason: "The note failed" } }));
        const key = term.toLowerCase();
        const t = tallyRef.current;
        if (!t.queries.includes(key)) {
          updateTally({ ...t, found: t.found + best.totalSaved, queries: [...t.queries, key].slice(-200) });
        }
      }
    } catch (e) {
      if (no !== searchNo.current) return;
      setFound(null);
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setErrorCode((e as { code?: string }).code);
    } finally {
      if (no === searchNo.current) setLoading(null);
    }
  }

  // Lets the preview's state switcher run a search.
  useEffect(() => {
    const on = (e: Event) => void search((e as CustomEvent<string>).detail);
    window.addEventListener("rewards:search", on);
    return () => window.removeEventListener("rewards:search", on);
  });

  function toggleCard(id: string) {
    const next = myCards.includes(id) ? myCards.filter((c) => c !== id) : [...myCards, id];
    setMyCards(next);
    save(CARDS_KEY, next);
    if (!found) return;
    const ranked = rankOffers(found.results.map((r) => r.offer), next);
    const shown = ranked.find((r) => r.offer.storeName === chosen) ?? ranked[0];
    if (!shown) return;
    if (picked && shown.offer.storeName !== picked.offer.storeName) setMoved(`${shown.offer.storeName} is now lowest${next.length ? " with your cards" : ""}.`);
    setSay(spoken(shown, ranked[0]));
  }

  function pickStore(name: string) {
    const s = data?.results.find((r) => r.offer.storeName === name);
    if (!data || !s) return;
    setChosen(s === data.results[0] ? null : name);
    setMoved(null);
    setSay(spoken(s, data.results[0]));
  }

  /** On one column the full list sits far below the receipt, so bring the receipt back into view. */
  function pickFromList(name: string) {
    pickStore(name);
    if (window.matchMedia("(max-width: 860px)").matches) compareRef.current?.scrollIntoView({ behavior: smooth(), block: "start" });
  }

  function backToLowest() {
    if (best) pickStore(best.offer.storeName);
    // The button goes away, so the receipt takes its focus.
    compareRef.current?.querySelector<HTMLElement>("[data-receipt]")?.focus({ preventScroll: true });
  }

  function home() {
    setFound(null);
    setError(null);
    setQuery("");
    window.scrollTo({ top: 0, behavior: smooth() });
  }

  const best = data?.results[0];
  const picked = data?.results.find((r) => r.offer.storeName === chosen) ?? best;
  const photo = picked?.offer.image ?? data?.results.find((r) => r.offer.image)?.offer.image;
  const note: Explanation | null = !picked
    ? null
    : aiNote?.about === resultKey(picked)
      ? aiNote.note
      : { text: templateExplanation(picked), source: "template", check: { checked: 0, invented: [], reason: picked === best ? "You changed your cards" : "You picked another store" } };
  const inResults = !!(loading || data || error);

  return (
    <>
      <header className="nav band">
        <a href="/" className="brand" aria-label="Rewards home" onClick={(e) => { if (onHome) { e.preventDefault(); onHome(); } }}>
          <Logo />
          Rewards
        </a>
        <div className="nav-right">
          <SavingsPill tally={tally} />
          <a href="/stores" className="nav-link keep-sm">Stores</a>
          <a href="/#how" className="nav-link hide-sm" onClick={(e) => { if (onHome) { e.preventDefault(); onHome(); } }}>How it works</a>
        </div>
      </header>

      <main>

      <section className={`hero band${inResults ? " compact" : ""}`}>
        <div className="hero-inner">
          {!inResults && (
            <>
              <h1 className="app-h1">What are you buying?</h1>
              <p className="lede">Type a product. See what it costs after the store sale, Rakuten cash back and your card.</p>
            </>
          )}
          <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); void search(query); }}>
            <SearchIcon />
            <input
              id="q"
              aria-label="Product name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Product name"
              autoComplete="off"
              enterKeyHint="search"
            />
            <button className="btn primary" disabled={!!loading || !query.trim()}>
              {loading ? "Checking" : "Find my price"}
            </button>
          </form>
          <div className="chips" aria-label="Try an example">
            <span className="muted">Try</span>
            {examples.map((ex) => (
              <button key={ex} type="button" className="chip" onClick={() => void search(ex)}>{ex}</button>
            ))}
          </div>
          {!inResults && (
            <ul className="trust">
              <li><Check /> No sign-up</li>
              <li><Check /> No card numbers</li>
              <li><Check /> A source on every number</li>
            </ul>
          )}
        </div>
      </section>

      <div ref={resultsRef} className="results-anchor" />
      <p className="sr-only" role="status">{loading ? "" : say}</p>
      {inResults && (
        <section className="band results">
          {loading && <WorkingLog query={loading} />}

          {!loading && error && (
            <StateCard
              tone="bad"
              title={ERROR_TITLES[errorCode ?? ""] ?? "The price source did not answer"}
              body={errorCode && ERROR_TITLES[errorCode] ? error : `${error} We would rather show nothing than an old or made-up price.`}
              actions={errorCode === "quota" || errorCode === "visitor_limit" || errorCode === "daily_limit" || errorCode === "no_prices" ? undefined : <button className="btn primary" onClick={() => void search(query)}>Try again</button>}
            />
          )}

          {!loading && data && data.didYouMean && (
            <StateCard
              tone="ask"
              title={`Which "${data.query}" do you mean?`}
              body="Stores sell several products under that name. Pick one so we compare the same thing everywhere."
              actions={data.didYouMean.map((d) => (
                <button key={d} className="chip big" onClick={() => void search(d)}>{d}</button>
              ))}
            />
          )}

          {!loading && data && !data.didYouMean && !best && (
            <StateCard
              tone="empty"
              title={`No stores found for "${data.query}"`}
              body={data.message ?? "Try the full product name."}
              actions={examples.map((ex) => (
                <button key={ex} className="chip" onClick={() => void search(ex)}>{ex}</button>
              ))}
            />
          )}

          {!loading && data && best && picked && (
            <>
              <div className="product-head">
                {photo && <ProductPhoto key={photo} src={photo} />}
                <div className="grow">
                  <h1 className="product-title">{best.offer.title}</h1>
                  <p className="muted">
                    {data.storesChecked} stores, {myCards.length ? `your ${myCards.length} card${myCards.length > 1 ? "s" : ""}` : "any 2% card"}, checked {timeAgo(data.sources.prices.fetchedAt)}
                  </p>
                </div>
                {data.mode === "demo" && <span className="tag warn">Sample prices</span>}
              </div>

              {data.message && (
                <div className="notice"><span>{data.message}</span></div>
              )}

              {data.alternatives && (
                <details className="wrong">
                  <summary>Wrong product?</summary>
                  <div className="chips alt">
                    {data.alternatives.map((a) => (
                      <button key={a} type="button" className="chip" onClick={() => void search(a)}>{a}</button>
                    ))}
                  </div>
                </details>
              )}

              {data.stale && (
                <div className="notice">
                  <span>These prices are {timeAgo(data.sources.prices.fetchedAt).replace(" ago", "")} old. Stores change prices often.</span>
                  <button className="btn small" onClick={() => void search(data.query)}>Refresh</button>
                </div>
              )}

              <div className="grid" ref={compareRef}>
                {data.results.length > 1 && <StoreStrip results={data.results} picked={picked.offer.storeName} onPick={pickStore} />}
                <Receipt
                  r={picked}
                  best={best}
                  onBackToBest={backToLowest}
                  moved={moved}
                  picker={<CardPicker r={picked} cards={cards} popularIds={popularCardIds} selected={myCards} toggle={toggleCard} />}
                  sources={data.sources}
                  usingMyCards={myCards.length > 0}
                  note={note}
                  onDone={() => updateTally({ ...tallyRef.current, smartBuys: tallyRef.current.smartBuys + 1 })}
                />
                <aside className="side">
                  {data.results.length > 1 && <StoreList results={data.results} picked={picked.offer.storeName} onPick={pickFromList} />}
                  <ChecksPanel data={data} note={note} />
                </aside>
              </div>
            </>
          )}
        </section>
      )}
      </main>

      <footer className="band footer">
        <div className="brand small"><Logo /> Rewards</div>
        <p>
          {DISCLAIMER} Your card list and savings tally stay in this browser. <FooterLinks />
        </p>
      </footer>
    </>
  );
}

function StateCard(props: { tone: "bad" | "ask" | "empty"; title: string; body: string; actions?: React.ReactNode }) {
  const icon = { bad: "!", ask: "?", empty: "0" }[props.tone];
  return (
    <div className={`state ${props.tone}`} role={props.tone === "bad" ? "alert" : "status"}>
      <span className="state-icon" aria-hidden="true">{icon}</span>
      <div>
        <h2>{props.title}</h2>
        <p>{props.body}</p>
        {props.actions && <div className="state-actions">{props.actions}</div>}
      </div>
    </div>
  );
}

function SavingsPill({ tally }: { tally: Tally }) {
  if (tally.found <= 0) return null;
  return (
    <div className="pill" title={`${tally.smartBuys} finished. Cash back and card rewards found on this device, not money paid out. Store sales are not counted.`}>
      <span><span className="strong num">{money(tally.found)}</span> <span className="muted">in rewards<span className="hide-sm"> found</span></span></span>
    </div>
  );
}
