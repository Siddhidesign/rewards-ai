"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cards } from "@/data/cards";
import { findStore } from "@/data/stores";
import { demoOffers } from "@/lib/demo";
import { templateExplanation } from "@/lib/explain";
import { buildResponse } from "@/lib/respond";
import { rankOffers, cardRate } from "@/lib/stack";
import type { Explanation } from "@/lib/types";
import { ChecksPanel } from "./Checks";
import { Receipt } from "./Receipt";
import { StoreList } from "./Compare";
import { PriceDrop, TryTheMath } from "./Story";
import { Suggestions, WorkTrail } from "./Hero";
import { CardArt, Check, Cross, Logo, money, SearchIcon, StoreLogo } from "./parts";

/* The sample shopper has two common cards, so all three savings show up. */
const SAMPLE_CARDS = ["amex-blue-cash-everyday", "citi-double-cash"];

/* One sample search drives every product view on this page, so the page shows the real UI. */
function useSample() {
  return useMemo(() => {
    const data = buildResponse({
      query: "Bose QuietComfort",
      offers: demoOffers("bose quietcomfort"),
      mode: "demo",
      fetchedAt: new Date(Date.now() - 4 * 60e3),
      priceSourceName: "Sample prices",
    });
    data.results = rankOffers(demoOffers("bose quietcomfort"), SAMPLE_CARDS);
    const best = data.results[0];
    const note: Explanation = { text: templateExplanation(best), source: "ai", check: { checked: 3, invented: [] } };
    return { data, best, note };
  }, []);
}

/** Starts a search. On the live site it is a plain form to /app, so it works without JavaScript. */
function StartForm({ onStart, id, dark }: { onStart?: (q: string) => void; id: string; dark?: boolean }) {
  const [q, setQ] = useState("");
  return (
    <form
      className={`mk-search${dark ? " dark" : ""}`}
      action="/app"
      method="get"
      role="search"
      onSubmit={(e) => {
        if (!onStart) return;
        e.preventDefault();
        if (q.trim()) onStart(q.trim());
      }}
    >
      <SearchIcon />
      <label htmlFor={id} className="sr-only">Product name or link</label>
      <input id={id} name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Paste a product link or type a name" autoComplete="off" required />
      <button className="btn primary">Find my real price</button>
    </form>
  );
}

/* Adds .in to elements as they scroll into view; content is visible without JavaScript. */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".rv");
    document.documentElement.classList.add("rv-on");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
      { threshold: 0.15 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

const CMP: { group: string; rows: [string, number, number, number][] }[] = [
  { group: "The price", rows: [["Sale price", 1, 0, 0], ["Compared across stores", 0, 0, 0]] },
  { group: "The savings", rows: [["Cash back rate", 0, 1, 0], ["Which card earns the most", 0, 0, 1], ["All of it in one real price", 0, 0, 0]] },
  { group: "Your privacy", rows: [["Works without an account", 1, 1, 0], ["Never asks for your bank login", 1, 1, 0]] },
];

const STORES = ["Best Buy", "Amazon", "Target", "Walmart", "Apple", "The Home Depot", "Macy's", "Nike", "Kohl's", "B&H Photo"];

export default function Marketing({ onStart }: { onStart?: (q: string) => void }) {
  const { data, best, note } = useSample();
  useReveal();
  const go = (q: string) => (onStart ? onStart(q) : (window.location.href = `/app?q=${encodeURIComponent(q)}`));

  return (
    <div className="mk">
      <header className="mk-nav band">
        <a href="#top" className="brand"><Logo /> Rewards</a>
        <nav aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#tour">Product</a>
          <a href="#math">Try the math</a>
          <a href="#trust">Trust</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="btn primary small" href="/app" onClick={(e) => { if (onStart) { e.preventDefault(); onStart(""); } }}>Open the app</a>
      </header>

      {/* HERO */}
      <section className="band mk-hero" id="top">
        <div className="mk-hero-copy">
          <p className="mk-pill"><span className="dot-live" /> Free. No sign-up. Any US store.</p>
          <h1>Stop paying <span className="hl">the sticker price.</span></h1>
          <p className="mk-lede">
            Rewards adds up the store sale, Rakuten cash back and the credit card that earns the most, so you see the price you will really pay before you check out.
          </p>
          <StartForm onStart={onStart} id="q-hero" />
          <Suggestions go={go} />
        </div>

        <div className="mk-shot rv">
          <div className="win">
            <div className="win-bar"><i /><i /><i /><span>rewards / Bose QuietComfort</span></div>
            <div className="win-body">
              <Receipt r={best} sources={data.sources} usingMyCards note={note} onDone={() => {}} />
            </div>
            <div className="win-foot"><WorkTrail data={data} best={best} invented={note.check?.invented.length ?? 0} /></div>
          </div>
          <div className="float f1"><StoreLogo store={best.store} name={best.offer.storeName} size={28} /><div><b>Store sale</b><span>-{money((best.offer.listPrice ?? best.offer.price) - best.offer.price)}</span></div></div>
          <div className="float f2"><span className="rk">R</span><div><b>Rakuten {best.rakuten.pct}%</b><span>-{money(best.rakuten.dollars)}</span></div></div>
          {best.card && <div className="float f3"><CardArt card={best.card.card} /><div><b>{best.card.card.name}</b><span>{best.card.pct}% back, -{money(best.card.dollars)}</span></div></div>}
        </div>
      </section>

      {/* STORES */}
      <section className="band mk-stores" aria-label="Stores we compare">
        <p>Compares prices at the stores you already shop</p>
        <div className="marquee">
          <div className="track">
            {[...STORES, ...STORES].map((s, i) => (
              <span key={i} className="store-chip" aria-hidden={i >= STORES.length}>
                <StoreLogo store={findStore(s)} name={s} size={28} /> {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section className="band mk-section mk-problem">
        <div className="mk-head rv">
          <p className="kicker">The problem</p>
          <h2>Three ways to save. Three different apps. Nobody adds them up.</h2>
          <p>Scroll to watch one real price drop, one saving at a time.</p>
        </div>
        <PriceDrop best={best} />
        <p className="fine center">Sample prices for Bose QuietComfort Headphones. Your result depends on the day, the store and your cards.</p>
      </section>

      {/* HOW */}
      <section className="band mk-section" id="how">
        <div className="mk-head rv">
          <p className="kicker">How it works</p>
          <h2>From product name to real price in three steps</h2>
        </div>
        <ol className="how3">
          <li className="rv">
            <span className="how-n">1</span>
            <h3>Search any product</h3>
            <p>Type a name or paste a link from any store. No account, no card numbers.</p>
            <div className="how-ui"><div className="fake-input"><SearchIcon /> Bose QuietComfort<span className="caret" /></div></div>
          </li>
          <li className="rv">
            <span className="how-n">2</span>
            <h3>We stack every saving</h3>
            <p>We compare store prices, match Rakuten rates and check {cards.length} cards, then add it up in plain code.</p>
            <div className="how-ui logos">
              {STORES.slice(0, 5).map((s) => <StoreLogo key={s} store={findStore(s)} name={s} size={34} />)}
            </div>
          </li>
          <li className="rv">
            <span className="how-n">3</span>
            <h3>Buy with a plan</h3>
            <p>Follow the steps: open the store through Rakuten, check out, pay with the right card.</p>
            <div className="how-ui"><ul className="mini-steps"><li><Check size={14} /> Open through Rakuten</li><li><Check size={14} /> Buy at {best.offer.storeName}</li><li className="todo">Pay with {best.card?.card.name}</li></ul></div>
          </li>
        </ol>
      </section>

      {/* TOUR */}
      <Tour data={data} best={best} note={note} />

      {/* CALCULATOR */}
      <section className="band mk-section" id="math">
        <div className="mk-head rv">
          <p className="kicker">Try the math</p>
          <h2>How much are you leaving at checkout?</h2>
          <p>Pick a store, a price and the card in your wallet. This uses the same math as the app.</p>
        </div>
        <div className="rv"><TryTheMath onOpen={() => (onStart ? onStart("") : (window.location.href = "/app"))} /></div>
      </section>

      {/* TRUST / AI */}
      <section className="band mk-trust" id="trust">
        <div className="mk-head rv">
          <p className="kicker">AI with guardrails</p>
          <h2>The AI never touches your numbers</h2>
          <p>Prices, rates and math come from data and code. Claude writes one sentence on how to get the price, and a check reads that sentence before you do.</p>
        </div>
        <div className="trust-grid">
          <div className="trust-card rv">
            <h3>Every number has a source</h3>
            <p>Tap any line to see where it came from and when. Rates we have not verified are labeled Estimate. A store we do not know shows 0%, never a guess.</p>
            <div className="src-demo">
              <div><span>Rakuten cash back <b>1%</b></span><span className="conf est">Estimate</span></div>
              <div className="src-line">Source: Rakuten store pages, kept by hand. Rates change often.</div>
            </div>
          </div>
          <div className="trust-card rv">
            <h3>Wrong numbers get caught</h3>
            <p>If the AI writes a dollar amount or percent that is not in our data, its sentence is thrown out and you see a plain one built from the numbers.</p>
            <div className="guard-demo">
              <div className="draft"><span className="who">AI draft</span><s>Buy at Best Buy and save $180.00 today.</s></div>
              <div className="verdict"><Cross size={14} /> $180.00 is not in our data</div>
              <div className="final-line"><span className="who ok">Shown</span>Buy at Best Buy for {money(best.offer.price)}, then save {money(best.totalSaved)} more.</div>
            </div>
          </div>
          <div className="trust-card rv">
            <h3>When it can't find something, it says so</h3>
            <ul className="fail-list">
              <li><b>Unclear product</b> We ask which one you mean.</li>
              <li><b>Nothing found</b> We say so and suggest a fuller name.</li>
              <li><b>Price source down</b> No prices at all, not old ones.</li>
              <li><b>Old prices</b> We show their age and offer a refresh.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* COMPARE */}
      <section className="band mk-section">
        <div className="mk-head rv">
          <p className="kicker">Why Rewards</p>
          <h2>Each app shows you one piece. Rewards shows the whole price.</h2>
        </div>
        <div className="cmp-wrap rv">
          <table className="cmp">
            <thead>
              <tr><th scope="col"><span className="sr-only">What you see</span></th><th scope="col">Store site</th><th scope="col">Cash back site</th><th scope="col">Card app</th><th scope="col" className="us">Rewards</th></tr>
            </thead>
            {/* Rows are grouped so the table reads in three short chunks (Astryx table-comparison, Miller). */}
            {CMP.map((g) => (
              <tbody key={g.group}>
                <tr className="cmp-group"><th scope="rowgroup">{g.group}</th><td colSpan={3} /><td className="us" /></tr>
                {g.rows.map(([t, a, b, c]) => (
                  <tr key={t}>
                    <th scope="row">{t}</th>
                    {[a, b, c].map((v, i) => <td key={i}>{v ? <Yes /> : <No />}</td>)}
                    <td className="us"><Yes /></td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      {/* PROMISE */}
      <section className="band mk-section">
        <div className="promise rv">
          <div>
            <p className="kicker">Privacy</p>
            <h2>We never ask for anything that could cost you</h2>
          </div>
          <ul>
            <li><Check /> No account or email</li>
            <li><Check /> No card numbers or bank login</li>
            <li><Check /> Your card picks stay in your browser</li>
            <li><Check /> No affiliate links, so no reason to push a store</li>
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="band mk-section" id="faq">
        <div className="mk-head rv"><p className="kicker">FAQ</p><h2>Questions people ask first</h2></div>
        <div className="faq">
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="band mk-cta">
        <div className="cta-box rv">
          <h2>Check your next purchase before you pay</h2>
          <p>It takes one search. No sign-up.</p>
          <StartForm onStart={onStart} id="q-cta" dark />
        </div>
      </section>

      <MobileCta onStart={onStart} />
      <footer className="band footer mk-foot">
        <div className="foot-row">
          <div className="brand small"><Logo /> Rewards</div>
          <nav aria-label="Footer"><a href="#how">How it works</a><a href="#tour">Product</a><a href="#math">Try the math</a><a href="#trust">Trust</a><a href="#faq">FAQ</a></nav>
        </div>
        <p>A guide for before you buy. Prices, cash back and card rates change often, so confirm with the store, Rakuten and your card issuer. Not financial advice. Store names belong to their owners; Rewards is not affiliated with them.</p>
        <div className="wordmark" aria-hidden="true">rewards</div>
      </footer>
    </div>
  );
}

/* Fitts: on phones the main action sits in the thumb zone once the hero search scrolls away. */
function MobileCta({ onStart }: { onStart?: (q: string) => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 700 && window.innerHeight + window.scrollY < document.body.scrollHeight - 500);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <a className={`mk-sticky${show ? " show" : ""}`} href="/app" onClick={(e) => { if (onStart) { e.preventDefault(); onStart(""); } }}>
      Find my real price <span aria-hidden="true">&rarr;</span>
    </a>
  );
}

const FAQ: [string, string][] = [
  ["Is it free?", "Yes. There is no account, no plan and nothing to install."],
  ["How do you make money?", "Right now we don't. There are no ads and no affiliate links, so the cheapest store always wins, even when it pays nobody."],
  ["Are the prices live?", "On the live site, prices come from Google Shopping and show how old they are. If they are more than a few hours old, we tell you and offer a refresh."],
  ["Which cards do you know?", `${cards.length} popular US cards, using the rates their issuers publish. Pick yours and we only recommend from those.`],
  ["Why does a store show 0% cash back?", "Either the store is not on Rakuten, or it is not in our table yet. We show 0% and say which, instead of guessing a rate."],
  ["What does the AI do?", "Only one thing: it writes a short sentence on how to get the price. It never picks the store, the card or any number, and its sentence is checked against our data."],
  ["Does the price include tax and shipping?", "No. Rewards compares item prices. Tax, shipping and offers sent only to your account are not included."],
];

const Yes = () => <span className="yes" aria-label="Yes"><Check size={14} /></span>;
const No = () => <span className="no" aria-label="No">-</span>;

/* Product tour: real components with the sample search, one tab at a time. */
function Tour({ data, best, note }: ReturnType<typeof useSample>) {
  const tabs = ["Real price", "Best card", "Every store", "Sources and checks"] as const;
  const [t, setT] = useState<(typeof tabs)[number]>("Real price");
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setT((x) => tabs[(tabs.indexOf(x) + 1) % tabs.length]), 6000);
    return () => clearInterval(id);
  }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps

  const ranked = useMemo(() => {
    const cat = best.store?.category ?? "online_retail";
    return cards
      .map((c) => ({ c, ...cardRate(c, cat) }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);
  }, [best]);

  const copy: Record<(typeof tabs)[number], [string, string, string[]]> = {
    "Real price": ["One price, every saving in it", "A receipt you can read in five seconds: what the store charges, what comes back and what you really pay.", ["Each line shows its source", "Tick the steps as you go", "Counts up what you kept"]],
    "Best card": ["The right card for this store", "Card rewards change by store and category. We rank the cards for this exact purchase, or only yours if you pick them.", [`${cards.length} US cards compared`, "Points counted at 1 cent each", "Your picks stay in your browser"]],
    "Every store": ["Cheapest after rewards, not before", "A higher price can win once cash back and card rewards are in. We sort by what you really pay.", ["Shows how much more each store costs", "Notes which stores have cash back", "Opens the store in one tap"]],
    "Sources and checks": ["See how the answer was checked", "Every result lists what was checked, what is an estimate and what is not included.", ["Price age on every search", "Estimates labeled as estimates", "AI sentence checked for made-up numbers"]],
  };
  const [title, body, points] = copy[t];

  return (
    <section className="band mk-section mk-tour" id="tour">
      <div className="mk-head rv">
        <p className="kicker">The product</p>
        <h2>Everything you need at checkout, on one screen</h2>
      </div>
      <div className="tabs" role="tablist" aria-label="Product views">
        {tabs.map((x) => (
          <button key={x} role="tab" aria-selected={t === x} className={t === x ? "on" : ""} onClick={() => { setT(x); setAuto(false); }}>
            {x}
            {t === x && auto && <span className="tab-timer" />}
          </button>
        ))}
      </div>
      <div className="tour" ref={ref}>
        <div className="tour-copy" key={t}>
          <h3>{title}</h3>
          <p>{body}</p>
          <ul>{points.map((p) => <li key={p}><Check size={14} /> {p}</li>)}</ul>
        </div>
        <div className="tour-stage" key={t + "s"}>
          {t === "Real price" && <Receipt r={best} sources={data.sources} usingMyCards note={note} onDone={() => {}} />}
          {t === "Best card" && (
            <section className="panel">
              <h3>Best cards at {best.offer.storeName}</h3>
              <p className="muted small">For {money(best.offer.price)}, before Rakuten</p>
              <ol className="rank">
                {ranked.map((r, i) => (
                  <li key={r.c.id} className={i === 0 ? "top" : ""}>
                    <CardArt card={r.c} />
                    <div className="grow"><div className="strong">{r.c.name}</div><div className="muted small">{r.c.issuer}{r.note ? `, ${r.note}` : ""}</div></div>
                    <div className="right"><div className="strong num">{r.pct}%</div><div className="save small">-{money((best.offer.price * r.pct) / 100)}</div></div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {t === "Every store" && <StoreList results={data.results} picked={best.offer.storeName} />}
          {t === "Sources and checks" && <ChecksPanel data={data} note={note} />}
        </div>
      </div>
      <p className="fine center">Live product views with sample prices.</p>
    </section>
  );
}

