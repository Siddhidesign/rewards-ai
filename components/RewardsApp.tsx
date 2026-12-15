"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Card, SearchResponse, StackedOffer, Store } from "@/lib/types";

export interface Api {
  search(q: string, cardIds: string[]): Promise<SearchResponse>;
  explain(s: StackedOffer): Promise<{ text: string; source: string }>;
}

interface Props {
  api: Api;
  cards: Card[];
  popularCardIds: string[];
  examples: string[];
}

const CARDS_KEY = "rewards.myCards";
const TALLY_KEY = "rewards.tally";
const MILESTONES = [25, 100, 250, 500];

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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

export default function RewardsApp({ api, cards, popularCardIds, examples }: Props) {
  const [query, setQuery] = useState("");
  const [myCards, setMyCards] = useState<string[]>([]);
  const [tally, setTally] = useState<Tally>({ found: 0, smartBuys: 0, queries: [] });
  const [data, setData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = load<unknown>(CARDS_KEY, []);
    if (Array.isArray(saved)) setMyCards(saved.filter((x): x is string => typeof x === "string"));
    setTally(load<Tally>(TALLY_KEY, { found: 0, smartBuys: 0, queries: [] }));
  }, []);

  function updateTally(next: Tally) {
    setTally(next);
    save(TALLY_KEY, next);
  }

  async function search(q: string, cardIds = myCards) {
    const term = q.trim();
    if (!term) return;
    setQuery(term);
    setLoading(true);
    setError(null);
    try {
      const body = await api.search(term, cardIds);
      setData(body);
      const best = body.results[0];
      const key = term.toLowerCase();
      if (best && !tally.queries.includes(key)) {
        // Same number the result card shows as "you keep": regular price minus the real price.
        const kept = (best.offer.listPrice ?? best.offer.price) - best.finalPrice;
        updateTally({ ...tally, found: tally.found + Math.max(0, kept), queries: [...tally.queries, key].slice(-200) });
      }
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function toggleCard(id: string) {
    const next = myCards.includes(id) ? myCards.filter((c) => c !== id) : [...myCards, id];
    setMyCards(next);
    save(CARDS_KEY, next);
    if (data) void search(data.query, next);
  }

  const best = data?.results[0];
  const others = data?.results.slice(1) ?? [];
  const showResults = loading || data || error;

  return (
    <>
      <header className="nav band">
        <a href="/" className="brand" aria-label="Rewards home" onClick={(e) => { e.preventDefault(); setData(null); setQuery(""); setError(null); }}>
          <Logo />
          Rewards
        </a>
        <div className="nav-right">
          <SavingsPill tally={tally} />
          <a href="#how" className="nav-link">How it works</a>
        </div>
      </header>

      <section className={`hero band${showResults ? " compact" : ""}`}>
        <div className="hero-inner">
          {!showResults && (
            <>
              <h1>Know the real price before you buy.</h1>
              <p className="lede">
                One search checks store prices, Rakuten cash back and the card that earns the most, then stacks them into one price.
              </p>
            </>
          )}
          <form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              void search(query);
            }}
          >
            <SearchIcon />
            <input
              id="q"
              aria-label="Product name or link"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a product or paste a link"
              autoComplete="off"
              enterKeyHint="search"
            />
            <button className="btn primary" disabled={loading || !query.trim()}>
              {loading ? "Checking" : "Find my price"}
            </button>
          </form>
          <div className="chips" aria-label="Try an example">
            <span className="muted">Try</span>
            {examples.map((ex) => (
              <button key={ex} type="button" className="chip" onClick={() => void search(ex)}>
                {ex}
              </button>
            ))}
          </div>
          {!showResults && (
            <ul className="trust">
              <li><Check /> No sign-up</li>
              <li><Check /> No card numbers</li>
              <li><Check /> Nothing stored on our side</li>
            </ul>
          )}
        </div>
        {!showResults && <HeroPicture />}
      </section>

      {showResults && (
        <section className="band results" ref={resultsRef} aria-live="polite">
          {error && (
            <div className="notice error" role="alert">
              <span>{error}</span>
              <button className="btn small" onClick={() => void search(query)}>Try again</button>
            </div>
          )}
          {loading && !data && <Skeleton />}
          {data && (
            <>
              <div className="product-head">
                <div>
                  <h2>{best?.offer.title ?? data.query}</h2>
                  <p className="muted">
                    Checked {data.results.length} store{data.results.length === 1 ? "" : "s"} and{" "}
                    {myCards.length ? `your ${myCards.length} card${myCards.length > 1 ? "s" : ""}` : `${cards.length} popular cards`} just now
                  </p>
                </div>
                {data.mode === "demo" && <span className="tag warn">Sample prices</span>}
              </div>

              {data.message && (
                <div className="notice">
                  <span>{data.message}</span>
                </div>
              )}

              {best && (
                <div className={`grid${loading ? " dim" : ""}`}>
                  <BestCard r={best} api={api} usingMyCards={myCards.length > 0} onDone={(kept) => updateTally({ ...tally, smartBuys: tally.smartBuys + 1 })} />
                  <aside className="side">
                    <CardPicker
                      cards={cards}
                      popularIds={popularCardIds}
                      selected={myCards}
                      open={pickerOpen}
                      setOpen={setPickerOpen}
                      toggle={toggleCard}
                    />
                    {others.length > 0 && <Others best={best} others={others} />}
                  </aside>
                </div>
              )}
              <p className="fine">{data.dataAsOf} Points and miles counted at 1 cent each.</p>
            </>
          )}
        </section>
      )}

      <HowItWorks />

      <footer className="band footer">
        <div className="brand small"><Logo /> Rewards</div>
        <p>
          A guide for before you buy. Prices, cash back and card rates change often, so confirm with the store, Rakuten and your card
          issuer. Not financial advice. Your card picks and savings tally stay in this browser.
        </p>
      </footer>
    </>
  );
}

/* ---------- Best result ---------- */

function BestCard({ r, api, usingMyCards, onDone }: { r: StackedOffer; api: Api; usingMyCards: boolean; onDone: (kept: number) => void }) {
  const [note, setNote] = useState<{ text: string; source: string } | null>(null);
  const [done, setDone] = useState<boolean[]>([]);
  const steps = useMemo(() => {
    const s: { title: string; sub: string; href?: string; go?: string }[] = [];
    if (r.rakuten.pct > 0)
      s.push({ title: "Open the store through Rakuten", sub: `${r.rakuten.pct}% back, ${money(r.rakuten.dollars)}`, href: r.rakuten.url, go: "Open" });
    s.push({ title: `Buy at ${r.offer.storeName}`, sub: r.rakuten.pct > 0 ? "Check out in the same tab" : "Sale price already applied", href: r.offer.url, go: r.rakuten.pct > 0 ? undefined : "Go" });
    if (r.card) s.push({ title: `Pay with ${r.card.card.name}`, sub: `${r.card.pct}% back, ${money(r.card.dollars)}` });
    return s;
  }, [r]);

  useEffect(() => {
    setDone(steps.map(() => false));
    setNote(null);
    let live = true;
    api.explain(r).then((n) => live && setNote(n)).catch(() => {});
    return () => {
      live = false;
    };
  }, [r, steps, api]);

  const count = done.filter(Boolean).length;
  const complete = count === steps.length && steps.length > 0;
  const was = r.offer.listPrice;
  const kept = (was ?? r.offer.price) - r.finalPrice;

  function tick(i: number) {
    const next = done.map((d, j) => (j === i ? !d : d));
    setDone(next);
    if (next.every(Boolean) && !complete) onDone(kept);
  }

  return (
    <article className="best">
      <div className="best-top">
        <StoreLogo store={r.store} name={r.offer.storeName} />
        <div className="grow">
          <div className="store-name">{r.offer.storeName}</div>
          <div className="muted small">{r.offer.title}</div>
        </div>
        <span className="tag good">{usingMyCards ? "Best for you" : "Lowest real price"}</span>
      </div>

      <div className="real">
        <span className="muted small">Your real price</span>
        <div className="big">{money(r.finalPrice)}</div>
        <p className="muted">
          Pay {money(r.offer.price)} at checkout{was ? `, was ${money(was)}` : ""}. {money(r.rakuten.dollars + (r.card?.dollars ?? 0))} comes back later.
        </p>
      </div>

      <Breakdown r={r} />

      <div className="steps">
        <div className="steps-head">
          <span className="strong">{steps.length} steps to get this price</span>
          <span className="muted small">{count} of {steps.length} done</span>
        </div>
        <div className="progress" aria-hidden="true"><span style={{ width: `${(count / steps.length) * 100}%` }} /></div>
        <ol>
          {steps.map((s, i) => (
            <li key={s.title} className={done[i] ? "done" : ""}>
              <button className="tick" aria-pressed={!!done[i]} aria-label={`Mark step ${i + 1} done`} onClick={() => tick(i)}>
                {done[i] ? <Check /> : i + 1}
              </button>
              <div className="grow">
                <div className="strong">{s.title}</div>
                <div className="muted small">{s.sub}</div>
              </div>
              {s.href && s.go && (
                <a className="btn small primary" href={s.href} target="_blank" rel="noopener noreferrer" onClick={() => !done[i] && tick(i)}>
                  {s.go} <Arrow />
                </a>
              )}
            </li>
          ))}
        </ol>
      </div>

      <p className="note">
        {note ? note.text : <span className="line-skel" />}
        {note?.source === "ai" && <span className="muted small"> Written by AI from the numbers above.</span>}
      </p>
      {r.card?.card.caveat && <p className="muted small">{r.card.card.caveat}</p>}

      {complete && (
        <div className="peak" role="status">
          <div className="peak-amount">{money(kept)}</div>
          <div>
            <div className="strong">You kept {money(kept)} on this buy.</div>
            <div className="small">That is {Math.round((kept / (was ?? r.offer.price)) * 100)}% off the {was ? "regular" : "store"} price. Nice work.</div>
          </div>
        </div>
      )}
    </article>
  );
}

/** The one picture: list price shrinking to the real price, layer by layer. */
function Breakdown({ r }: { r: StackedOffer }) {
  const top = r.offer.listPrice ?? r.offer.price;
  const sale = top - r.offer.price;
  const rows = [
    { label: r.offer.listPrice ? `${r.offer.storeName} sale` : `${r.offer.storeName} price`, pct: r.offer.listPrice ? Math.round((sale / top) * 100) : null, amt: sale, cls: "sale", show: sale > 0 },
    { label: "Rakuten cash back", pct: r.rakuten.pct, amt: r.rakuten.dollars, cls: "rak", show: true },
    { label: r.card ? r.card.card.name : "Card", pct: r.card?.pct ?? 0, amt: r.card?.dollars ?? 0, cls: "card", show: !!r.card, art: r.card?.card.art },
  ].filter((x) => x.show);
  const w = (n: number) => `${Math.max(0, (n / top) * 100)}%`;

  return (
    <div className="breakdown">
      <div className="bar" role="img" aria-label={`From ${money(top)} to ${money(r.finalPrice)}`}>
        <span className="seg final" style={{ width: w(r.finalPrice) }} />
        {rows.map((x) => (
          <span key={x.cls} className={`seg ${x.cls}`} style={{ width: w(x.amt) }} />
        ))}
      </div>
      <ul>
        {rows.map((x) => (
          <li key={x.cls}>
            <span className={`dot ${x.cls}`} />
            <span className="grow">
              {x.label}
              {x.pct !== null && <span className="pct"> {x.pct}%</span>}
            </span>
            <span className={x.amt > 0 ? "save" : "muted"}>{x.amt > 0 ? `-${money(x.amt)}` : "None here"}</span>
          </li>
        ))}
      </ul>
      {r.card?.note && <p className="muted small">{r.card.card.name}: {r.card.note}.</p>}
    </div>
  );
}

/* ---------- Side column ---------- */

function Others({ best, others }: { best: StackedOffer; others: StackedOffer[] }) {
  return (
    <section className="panel">
      <h3>Other stores</h3>
      <ul className="others">
        {others.map((o) => (
          <li key={o.offer.storeName}>
            <StoreLogo store={o.store} name={o.offer.storeName} />
            <div className="grow">
              <div className="strong">{o.offer.storeName}</div>
              <div className="muted small">
                {o.card ? o.card.card.name : "Any card"} · {o.rakuten.pct > 0 ? `Rakuten ${o.rakuten.pct}%` : "no Rakuten"}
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

function CardPicker(props: {
  cards: Card[];
  popularIds: string[];
  selected: string[];
  open: boolean;
  setOpen: (v: boolean) => void;
  toggle: (id: string) => void;
}) {
  const { cards, popularIds, selected, open, setOpen, toggle } = props;
  const [all, setAll] = useState(false);
  const list = all ? cards : cards.filter((c) => popularIds.includes(c.id) || selected.includes(c.id));
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3>{selected.length ? `Your cards (${selected.length})` : "Using the best card on the market"}</h3>
          <p className="muted small">{selected.length ? "We only pick from these." : "Add yours to see what you can earn today."}</p>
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
          {!all && (
            <button className="link" onClick={() => setAll(true)}>
              Show all {cards.length} cards
            </button>
          )}
          <p className="muted small">Saved in this browser only. We never ask for card numbers.</p>
        </>
      )}
    </section>
  );
}

/* ---------- Gamification: savings found on this device ---------- */

function SavingsPill({ tally }: { tally: Tally }) {
  const next = MILESTONES.find((m) => m > tally.found) ?? MILESTONES[MILESTONES.length - 1];
  const pct = Math.min(100, (tally.found / next) * 100);
  if (tally.found <= 0) return null;
  return (
    <div className="pill" title={`${tally.smartBuys} smart buy${tally.smartBuys === 1 ? "" : "s"} finished`}>
      <span className="ring" style={{ ["--p" as string]: `${pct}` }} aria-hidden="true" />
      <span>
        <span className="strong num">{money(tally.found)}</span> <span className="muted">found</span>
      </span>
      <span className="muted small hide-sm">next goal {money(next)}</span>
    </div>
  );
}

/* ---------- Static sections ---------- */

function HowItWorks() {
  const items = [
    { t: "Store price", d: "We check current offers across US stores and keep the sale price.", cls: "sale" },
    { t: "Rakuten cash back", d: "Start from Rakuten and the store pays you a percent back. We link you to the live rate.", cls: "rak" },
    { t: "Best card", d: "Each card earns more at some stores. We pick the one that earns most here, from your cards or the market.", cls: "card" },
  ];
  return (
    <section className="band how" id="how">
      <h2>Three layers, one real price</h2>
      <ol className="layers">
        {items.map((x) => (
          <li key={x.t}>
            <span className={`dot big ${x.cls}`} />
            <h3>{x.t}</h3>
            <p>{x.d}</p>
          </li>
        ))}
      </ol>
      <div className="limits">
        <h3>What the AI does, and what it does not</h3>
        <p>
          The AI writes one short note on how to get your price. Every price and percent comes from store, Rakuten and card data, never from
          the AI. If it writes a number we did not give it, we drop the note and show a plain one.
        </p>
        <h3>Honest limits</h3>
        <p>
          Prices can be a few hours old and Rakuten rates change during sales. Card networks decide store categories, so a store may not count
          the way you expect. We cannot see offers targeted to your account, and we do not track purchases or promise payouts.
        </p>
      </div>
    </section>
  );
}

function HeroPicture() {
  return (
    <div className="hero-pic" aria-hidden="true">
      <div className="demo-card">
        <div className="best-top">
          <span className="logo" style={{ background: "#0046be", color: "#fff200" }}>BB</span>
          <div className="grow">
            <div className="store-name">Best Buy</div>
            <div className="muted small">Apple AirPods Pro 2</div>
          </div>
          <span className="tag good">Best for you</span>
        </div>
        <span className="muted small">Your real price</span>
        <div className="big">$191.04</div>
        <div className="bar">
          <span className="seg final" style={{ width: "76.7%" }} />
          <span className="seg sale" style={{ width: "20%" }} />
          <span className="seg rak" style={{ width: "0.8%" }} />
          <span className="seg card" style={{ width: "2.4%" }} />
        </div>
        <ul>
          <li><span className="dot sale" /><span className="grow">Sale <span className="pct">20%</span></span><span className="save">-$50.00</span></li>
          <li><span className="dot rak" /><span className="grow">Rakuten <span className="pct">1%</span></span><span className="save">-$1.99</span></li>
          <li><span className="dot card" /><span className="grow">Blue Cash Everyday <span className="pct">3%</span></span><span className="save">-$5.97</span></li>
        </ul>
      </div>
      <p className="muted small center">Example with sample prices</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid">
      <div className="best skel">
        <span className="line-skel w40" />
        <span className="line-skel big" />
        <span className="line-skel" />
        <span className="line-skel w70" />
      </div>
      <div className="panel skel">
        <span className="line-skel w40" />
        <span className="line-skel" />
        <span className="line-skel" />
      </div>
    </div>
  );
}

/* ---------- Small pieces ---------- */

function StoreLogo({ store, name }: { store: Store | null; name: string }) {
  const b = store?.brand ?? { bg: "var(--chip)", fg: "var(--ink)", mark: name.slice(0, 1).toUpperCase() };
  return (
    <span className="logo" style={{ background: b.bg, color: b.fg }}>
      {b.mark || <AppleMark />}
    </span>
  );
}

function CardArt({ card }: { card: Card }) {
  const [a, b] = card.art ?? ["#333", "#666"];
  return (
    <span className="card-art" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} title={card.name}>
      <span className="chip-mark" />
    </span>
  );
}

const Logo = () => (
  <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="var(--brand)" />
    <path d="M9 21.5 14 16l3.5 3.5L23 12" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="12" r="2.2" fill="var(--accent)" />
  </svg>
);
const SearchIcon = () => (
  <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" fill="none" />
    <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  </svg>
);
const AppleMark = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM14.1 5.8c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z" />
  </svg>
);
