"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Card, Explanation, SearchResponse, StackedOffer } from "@/lib/types";
import { templateExplanation } from "@/lib/explain";
import { rankOffers } from "@/lib/stack";
import { ChecksPanel, WorkingLog } from "./Checks";
import { Receipt } from "./Receipt";
import { DISCLAIMER, FooterLinks } from "./SiteFrame";
import { CardArt, Check, Logo, money, SearchIcon, StoreLogo, timeAgo } from "./parts";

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
const TALLY_KEY = "rewards.tally";
const MILESTONES = [25, 100, 250, 500];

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

export default function RewardsApp({ api, cards, popularCardIds, examples, initialQuery, onHome }: Props) {
  const [query, setQuery] = useState("");
  const [myCards, setMyCards] = useState<string[]>([]);
  const [tally, setTally] = useState<Tally>({ found: 0, smartBuys: 0, queries: [] });
  const [found, setFound] = useState<SearchResponse | null>(null);
  // Cards are matched to offers here, in the browser, so the list a visitor picks never leaves it.
  const data = useMemo(() => found && { ...found, results: rankOffers(found.results.map((r) => r.offer), myCards) }, [found, myCards]);
  const [note, setNote] = useState<Explanation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [loading, setLoading] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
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
    setNote(null);
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    const started = Date.now();
    try {
      const body = await api.search(term);
      // Keep the working log up long enough to read; the first feedback is instant.
      const wait = Math.max(0, 1500 - (Date.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      setFound(body);
      const best = rankOffers(body.results.map((r) => r.offer), cardIds)[0];
      if (best) {
        api
          .explain(best)
          .then(setNote)
          .catch(() => setNote({ text: "", source: "template", check: { checked: 0, invented: [], reason: "The note failed" } }));
        const key = term.toLowerCase();
        const t = tallyRef.current;
        if (!t.queries.includes(key)) {
          const kept = (best.offer.listPrice ?? best.offer.price) - best.finalPrice;
          updateTally({ ...t, found: t.found + Math.max(0, kept), queries: [...t.queries, key].slice(-200) });
        }
      }
    } catch (e) {
      setFound(null);
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setErrorCode((e as { code?: string }).code);
    } finally {
      setLoading(null);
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
    // The receipt updates in place. Its note is rebuilt from the numbers; the AI only writes one per search.
    const best = found && rankOffers(found.results.map((r) => r.offer), next)[0];
    if (best) setNote({ text: templateExplanation(best), source: "template", check: { checked: 0, invented: [], reason: "You changed your cards" } });
  }

  function home() {
    setFound(null);
    setError(null);
    setQuery("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const best = data?.results[0];
  const others = data?.results.slice(1) ?? [];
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
      {inResults && (
        <section className="band results" aria-live="polite">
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

          {!loading && data && best && (
            <>
              <div className="product-head">
                <div>
                  <h2>{best.offer.title}</h2>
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
                <div className="chips alt" aria-label="Other products">
                  <span className="muted">Not this one?</span>
                  {data.alternatives.map((a) => (
                    <button key={a} type="button" className="chip" onClick={() => void search(a)}>{a}</button>
                  ))}
                </div>
              )}

              {data.stale && (
                <div className="notice">
                  <span>These prices are {timeAgo(data.sources.prices.fetchedAt).replace(" ago", "")} old. Stores change prices often.</span>
                  <button className="btn small" onClick={() => void search(data.query)}>Refresh</button>
                </div>
              )}

              <div className="grid">
                <Receipt
                  r={best}
                  sources={data.sources}
                  usingMyCards={myCards.length > 0}
                  note={note}
                  onDone={() => updateTally({ ...tallyRef.current, smartBuys: tallyRef.current.smartBuys + 1 })}
                />
                <aside className="side">
                  <ChecksPanel data={data} note={note} />
                  <CardPicker cards={cards} popularIds={popularCardIds} selected={myCards} open={pickerOpen} setOpen={setPickerOpen} toggle={toggleCard} />
                  {others.length > 0 && <Others best={best} others={others} />}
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

export function Others({ best, others }: { best: StackedOffer; others: StackedOffer[] }) {
  return (
    <section className="panel">
      <h3>Other stores</h3>
      <ul className="others">
        {others.map((o) => (
          <li key={o.offer.storeName}>
            <StoreLogo store={o.store} name={o.offer.storeName} size={40} />
            <div className="grow">
              <div className="strong">{o.offer.storeName}</div>
              <div className="muted small">
                {o.card ? o.card.card.name : "none of your cards work here"} · {o.rakuten.status === "unknown" ? "Rakuten unknown" : o.rakuten.pct > 0 ? `Rakuten ${o.rakuten.pct}%` : "no Rakuten"}
              </div>
            </div>
            <div className="right">
              <div className="strong num">{money(o.finalPrice)}</div>
              <div className="muted small">+{money(o.finalPrice - best.finalPrice)} more</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CardPicker(props: { cards: Card[]; popularIds: string[]; selected: string[]; open: boolean; setOpen: (v: boolean) => void; toggle: (id: string) => void }) {
  const { cards, popularIds, selected, open, setOpen, toggle } = props;
  const [all, setAll] = useState(false);
  const list = all ? cards : cards.filter((c) => popularIds.includes(c.id) || selected.includes(c.id));
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>{selected.length ? `Your cards (${selected.length})` : "Using any 2% card"}</h3>
          <p className="muted small">{selected.length ? "We only pick from these." : "Add yours to see your real rate."}</p>
        </div>
        <button className="btn small" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Done" : selected.length ? "Edit" : "Add cards"}
        </button>
      </div>
      {!open && selected.length > 0 && (
        <div className="mini-cards">
          {cards.filter((c) => selected.includes(c.id)).map((c) => (
            <span key={c.id} className="mini"><CardArt card={c} />{c.name}</span>
          ))}
        </div>
      )}
      {open && (
        <>
          <ul className="card-list">
            {list.map((c) => (
              <li key={c.id}>
                <label className="card-row">
                  <CardArt card={c} />
                  <span className="grow">
                    <span className="strong">{c.name}</span>
                    <span className="muted small"> {c.issuer}</span>
                  </span>
                  <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggle(c.id)} />
                </label>
              </li>
            ))}
          </ul>
          {!all && <button className="link" onClick={() => setAll(true)}>Show all {cards.length} cards</button>}
          <p className="muted small">Saved in this browser only. We never ask for card numbers.</p>
        </>
      )}
    </section>
  );
}

function SavingsPill({ tally }: { tally: Tally }) {
  if (tally.found <= 0) return null;
  const next = MILESTONES.find((m) => m > tally.found) ?? MILESTONES[MILESTONES.length - 1];
  const pct = Math.min(100, (tally.found / next) * 100);
  return (
    <div className="pill" title={`${tally.smartBuys} finished. Counts savings found on this device, not money paid out.`}>
      <span className="ring" style={{ ["--p" as string]: `${pct}` }} aria-hidden="true" />
      <span><span className="strong num">{money(tally.found)}</span> <span className="muted">found</span></span>
      <span className="muted small hide-sm">next goal {money(next)}</span>
    </div>
  );
}
