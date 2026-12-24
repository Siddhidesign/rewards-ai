"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { resultKey } from "@/lib/stack";
import type { Confidence, Explanation, Sources, StackedOffer } from "@/lib/types";
import { Arrow, Check, CONF, ConfidenceChip, CountTo, Info, money, reducedMotion, StoreLogo, timeAgo } from "./parts";

interface Line {
  id: string;
  label: string;
  pct?: string;
  amt: number;
  kind: "base" | "minus" | "sub";
  conf?: Confidence;
  /** Replaces the confidence word: a live price is as Google lists it, not something we verified. */
  confLabel?: string;
  source?: { name: string; when?: string; href?: string; hrefLabel?: string; note?: string };
}

/** A short fade, so a changed part reads as the same receipt with new numbers. */
function fade(el: HTMLElement | null) {
  if (el && !reducedMotion()) el.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
}

/**
 * One store's result as a receipt, each line with its source. It prints line by line once per search.
 * When the store or the cards change it stays in place and only its numbers switch.
 */
export function Receipt(props: {
  r: StackedOffer;
  sources: Sources;
  usingMyCards: boolean;
  note: Explanation | null;
  onDone: () => void;
  /** The lowest result, when the receipt can show another store. */
  best?: StackedOffer;
  onBackToBest?: () => void;
  /** Shown when ticking a card moved the receipt to another store. */
  moved?: string | null;
  /** The card list, opened from the card line. Left out where cards cannot be changed. */
  picker?: React.ReactNode;
}) {
  const { r, sources, usingMyCards, note, onDone, best = r, onBackToBest, moved, picker } = props;
  const id = resultKey(r);
  const [firstId] = useState(id);
  const [settled, setSettled] = useState(false);
  if (!settled && id !== firstId) setSettled(true);
  const [ticks, setTicks] = useState<Record<string, boolean[]>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [allLines, setAllLines] = useState(false);
  const top = useRef<HTMLElement>(null);
  const linesRef = useRef<HTMLUListElement>(null);
  const total = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const was = r.offer.listPrice;
  const back = r.totalSaved;
  const from = [r.rakuten.dollars > 0 && "Rakuten", r.card && r.card.dollars > 0 && "your card"].filter(Boolean).join(" and ");

  const lines = useMemo<Line[]>(() => {
    const priceSrc = { name: sources.prices.name, when: timeAgo(sources.prices.fetchedAt), href: r.offer.url, hrefLabel: `Open ${r.offer.storeName}` };
    const l: Line[] = [];
    const live = sources.prices.live ? { conf: "verified" as const, confLabel: "Live" } : { conf: "estimate" as const, confLabel: "Sample" };
    if (was) {
      l.push({ id: "reg", label: "Regular price", amt: was, kind: "base", ...live, source: priceSrc });
      l.push({ id: "sale", label: `${r.offer.storeName} sale`, pct: `${Math.round(((was - r.offer.price) / was) * 100)}%`, amt: was - r.offer.price, kind: "minus", ...live, source: priceSrc });
    }
    l.push({ id: "pay", label: "You pay at checkout", amt: r.offer.price, kind: was ? "sub" : "base", ...live, source: priceSrc });
    l.push({
      id: "rak", label: "Rakuten cash back", pct: `${r.rakuten.pct}%`, amt: r.rakuten.dollars, kind: "minus", conf: r.rakuten.status,
      source: r.rakuten.status === "unknown"
        ? { name: "This store is not in our Rakuten table", note: "We show 0% instead of guessing. Search Rakuten for this store to check.", href: "https://www.rakuten.com", hrefLabel: "Search Rakuten" }
        : { name: sources.rakuten.name, when: sources.rakuten.asOf, href: r.rakuten.url, hrefLabel: "See live rate on Rakuten", note: [r.rakuten.note, "Rates change often, especially during sales."].filter(Boolean).join(" ") },
    });
    if (!r.card) l.push({ id: "card", label: "None of your cards work here", amt: 0, kind: "minus" });
    else
      l.push({
        id: "card", label: r.card.card.name, pct: `${r.card.pct}%`, amt: r.card.dollars, kind: "minus", conf: r.card.card.generic || r.card.card.unconfirmed ? "estimate" : sources.cards.status,
        source: { name: sources.cards.name, when: sources.cards.asOf, note: [r.card.card.generic ? "Many no-fee cards pay a flat 2%. Pick your own cards for an exact rate." : r.card.card.unconfirmed, r.card.note && `${r.card.note.charAt(0).toUpperCase()}${r.card.note.slice(1)}.`, r.card.card.currency === "points" ? "Points counted at 1 cent each." : ""].filter(Boolean).join(" ") || undefined },
      });
    return l;
  }, [r, sources, was]);

  const steps = useMemo(() => {
    const s: { title: string; sub: string; href?: string; go?: string }[] = [];
    if (r.rakuten.pct > 0) s.push({ title: "Open the store through Rakuten", sub: `${r.rakuten.pct}% back, ${money(r.rakuten.dollars)}`, href: r.rakuten.url, go: "Open" });
    s.push({ title: `Buy at ${r.offer.storeName}`, sub: r.rakuten.pct > 0 ? "Check out in that same tab" : r.offer.listPrice ? "The sale price is already on" : "The price above is what you pay", href: r.offer.url, go: r.rakuten.pct > 0 ? undefined : "Go" });
    if (r.card) s.push({ title: r.card.card.generic ? "Pay with any 2% cash back card" : `Pay with ${r.card.card.name}`, sub: `${r.card.pct}% back, ${money(r.card.dollars)}` });
    else s.push({ title: `Pay with a card ${r.offer.storeName} takes`, sub: "None of the cards you picked work there" });
    return s;
  }, [r]);

  // A new store fades the whole receipt; a new card only fades the total, so the open card list stays still.
  const store = r.offer.storeName;
  useEffect(() => {
    if (settled) [top.current, linesRef.current].forEach(fade);
  }, [store]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (settled) fade(total.current);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ticks are kept for each store and card, so looking at another store never loses them.
  const done = ticks[id] ?? steps.map(() => false);
  const more = r.finalPrice - best.finalPrice;
  const isBest = store === best.offer.storeName;
  const count = done.filter(Boolean).length;
  const complete = steps.length > 0 && count === steps.length;
  function tick(i: number) {
    const next = done.map((d, j) => (j === i ? !d : d));
    setTicks({ ...ticks, [id]: next });
    if (next.every(Boolean) && !complete) onDone();
  }

  return (
    <article className="receipt-wrap">
      <div className={`receipt${settled ? " settled" : ""}`} tabIndex={-1} data-receipt>
        <header className="rc-head" ref={top}>
          <StoreLogo store={r.store} name={r.offer.storeName} />
          <div className="grow">
            <div className="store-name">{r.offer.storeName}</div>
            <div className="muted small">{r.offer.title}</div>
          </div>
          {isBest && <span className="tag good">{usingMyCards ? "Best with your cards" : "Lowest after rewards"}</span>}
        </header>
        {!isBest && (
          <div className="rc-compare">
            <span>{more >= 0.005 ? <><b className="num">{money(more)}</b> more than {best.offer.storeName} after rewards</> : `Same price as ${best.offer.storeName} after rewards`}</span>
            {onBackToBest && <button type="button" className="btn small" onClick={onBackToBest}>Back to lowest</button>}
          </div>
        )}
        {isBest && moved && <div className="rc-compare good"><span>{moved}</span></div>}

        <ul className={`rc-lines${allLines ? " all" : ""}`} ref={linesRef}>
          {lines.map((l, i) => (
            <li key={l.id} className={`rc-line ${l.kind} ${l.id}`} style={{ animationDelay: `${120 + i * 140}ms` }}>
              <div className="rc-row">
                <span className="rc-label">
                  {l.label}
                  {l.pct && <b> {l.pct}</b>}
                </span>
                {l.source && <button
                  className={`src-btn${open === l.id ? " on" : ""}`}
                  aria-expanded={open === l.id}
                  aria-label={`${l.confLabel ?? CONF[l.conf ?? "unknown"].label}. Where ${l.label} comes from`}
                  onClick={() => setOpen(open === l.id ? null : l.id)}
                >
                  {l.conf && <ConfidenceChip c={l.conf} label={l.confLabel} />}
                  <Info />
                </button>}
                <span className={`rc-amt${l.kind === "minus" ? (l.amt > 0 ? " save" : " none") : ""}`}>
                  {l.kind === "minus" ? (l.amt > 0 ? `-${money(l.amt)}` : "$0.00") : money(l.amt)}
                </span>
              </div>
              {open === l.id && l.source && (
                <div className="src">
                  <div><span className="muted">Source</span> {l.source.name}{l.source.when ? `, ${l.source.when}` : ""}</div>
                  {l.source.note && <div className="muted">{l.source.note}</div>}
                  {l.source.href && (
                    <a href={l.source.href} target="_blank" rel="noopener noreferrer">{l.source.hrefLabel} <Arrow /></a>
                  )}
                </div>
              )}
              {l.id === "card" && picker && (
                <>
                  <button type="button" className="rc-cards" aria-expanded={pickerOpen} onClick={() => setPickerOpen(!pickerOpen)}>
                    {pickerOpen ? "Done" : usingMyCards ? "Change my cards" : "Pick my cards"}
                  </button>
                  {pickerOpen && picker}
                </>
              )}
            </li>
          ))}
        </ul>

        <button type="button" className="rc-more" aria-expanded={allLines} onClick={() => setAllLines(!allLines)}>
          {allLines ? "Hide the math" : "See the math, line by line"}
        </button>

        <div className="rc-total" ref={total} style={{ animationDelay: `${160 + lines.length * 140}ms` }}>
          <div>
            <span className="rc-total-label">Pay at checkout</span>
            <span className="rc-final now">{money(r.offer.price)}</span>
          </div>
          {back > 0 && (
            <div>
              <span className="rc-total-label">{r.card?.card.generic ? "After rewards, any 2% card" : "After rewards"}</span>
              <span className="rc-final">{settled ? money(r.finalPrice) : <CountTo from={r.offer.price} to={r.finalPrice} ms={1100} />}</span>
            </div>
          )}
        </div>
        <p className="rc-later muted small">{back > 0 ? `You get ${money(back)} back later, from ${from}. It isn't guaranteed.` : "No cash back or card rewards here."} Before tax and shipping.</p>

        {complete && back > 0 && (
          <div className="stamp" role="status">
            <span>You get back</span>
            <b>{money(back)}</b>
          </div>
        )}
        <div className="zigzag" aria-hidden="true" />
      </div>

      <section className="steps">
        <div className="steps-head">
          <h2 className="panel-title">{steps.length} steps to get this price</h2>
          <span className="muted small">{count} of {steps.length}</span>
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
        <div className="ai-note">
          <span className={`ai-badge ${note?.source === "ai" ? "ai" : "plain"}`}>{note?.source === "ai" ? "AI" : "Plain"}</span>
          <p>{note ? note.text : <span className="line-skel" />}</p>
        </div>
        {complete && <p className="peak-line">{back > 0 ? `Nice. ${money(r.offer.price)} now, ${money(back)} back later.` : `Nice. You pay ${money(r.offer.price)}.`}</p>}
        {r.card?.card.caveat && <p className="muted small">{r.card.card.caveat}</p>}
      </section>
    </article>
  );
}
