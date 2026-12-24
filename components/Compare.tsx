"use client";

import { useEffect, useRef, useState } from "react";
import type { Card, StackedOffer } from "@/lib/types";
import { cardAt } from "@/lib/stack";
import { CardArt, money, StoreLogo } from "./parts";

/** "$2.96 more", or a plain word when there is no gap to show. */
function gap(s: StackedOffer, best: StackedOffer) {
  const more = s.finalPrice - best.finalPrice;
  return more >= 0.005 ? `+${money(more)} more` : "Same price";
}

interface StoresProps {
  /** Ranked, lowest first. */
  results: StackedOffer[];
  /** Name of the store on the receipt. */
  picked: string;
  onPick?: (storeName: string) => void;
}

/** One row of stores above the receipt on small screens. Tapping one switches the receipt. */
export function StoreStrip({ results, picked, onPick }: StoresProps) {
  const row = useRef<HTMLDivElement>(null);
  // Keeps the chosen store in view, also when it was picked in the full list below.
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && row.current) row.current.scrollLeft = el.offsetLeft - 16;
  }, [picked]);
  return (
    <div className="strip" role="group" aria-label="Stores, lowest price after rewards first" ref={row}>
      {results.map((s, i) => (
        <button key={s.offer.storeName} type="button" className="strip-store" aria-pressed={s.offer.storeName === picked} onClick={() => onPick?.(s.offer.storeName)}>
          <StoreLogo store={s.store} name={s.offer.storeName} size={32} />
          <span>
            <span className="strip-name">{s.offer.storeName}</span>
            <span className="strip-price num">{money(s.finalPrice)}{i === 0 && <em>Lowest</em>}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Every store with its price after rewards. Rows are buttons when `onPick` is given. */
export function StoreList({ results, picked, onPick }: StoresProps) {
  const best = results[0];
  return (
    <section className="panel stores">
      <h2 className="panel-title">Compare stores</h2>
      <p className="muted small">{onPick ? "Prices after rewards. Tap a store to see its receipt." : "Prices after rewards."}</p>
      <ul className="others">
        {results.map((s, i) => {
          const body = (
            <>
              <StoreLogo store={s.store} name={s.offer.storeName} size={40} />
              <span className="grow">
                <span className="strong">{s.offer.storeName}</span>
                <span className="muted small">
                  {s.card ? s.card.card.name : "None of your cards work here"} · {s.rakuten.status === "unknown" ? "Rakuten unknown" : s.rakuten.pct > 0 ? `Rakuten ${s.rakuten.pct}%` : "no Rakuten"}
                </span>
              </span>
              <span className="right">
                <span className="strong num">{money(s.finalPrice)}</span>
                <span className={`small num ${i === 0 ? "lowest" : "muted"}`}>{i === 0 ? "Lowest" : gap(s, best)}</span>
              </span>
            </>
          );
          return (
            <li key={s.offer.storeName}>
              {onPick ? (
                <button type="button" className="store-row" aria-pressed={s.offer.storeName === picked} onClick={() => onPick(s.offer.storeName)}>{body}</button>
              ) : (
                <div className="store-row">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The cards a visitor owns, each with what it pays on this product at this store. */
export function CardPicker(props: { r: StackedOffer; cards: Card[]; popularIds: string[]; selected: string[]; toggle: (id: string) => void }) {
  const { r, cards, popularIds, selected, toggle } = props;
  const [all, setAll] = useState(false);
  // Cards that are ticked when the list opens stay in it, so unticking one never makes its row vanish.
  const [kept] = useState(selected);
  // Best payer first when the list opens. The order then holds, so rows never move under a finger.
  const [order] = useState(() => [...cards].sort((a, b) => (cardAt(r, b)?.dollars ?? -1) - (cardAt(r, a)?.dollars ?? -1)));
  const list = order
    .filter((c) => all || popularIds.includes(c.id) || kept.includes(c.id) || selected.includes(c.id))
    .map((card) => ({ card, pays: cardAt(r, card) }));
  return (
    <div className="picker">
      <p className="small"><b>Which cards do you have?</b> <span className="muted">Dollars are for this item at {r.offer.storeName}.</span></p>
      <ul className={`card-list${all ? " all" : ""}`}>
        {list.map(({ card, pays }) => (
          <li key={card.id}>
            <label className="card-row">
              <input type="checkbox" checked={selected.includes(card.id)} onChange={() => toggle(card.id)} />
              <CardArt card={card} />
              <span className="grow">
                <span className="strong">{card.name}</span>
                <span className="muted small">{!pays ? `Not taken at ${r.offer.storeName}` : r.card?.card.id === card.id ? `${pays.pct}% here, used on this receipt` : `${pays.pct}% here`}</span>
              </span>
              {pays && <span className="card-pays num">{money(pays.dollars)}</span>}
            </label>
          </li>
        ))}
      </ul>
      {!all && list.length < cards.length && <button type="button" className="link" onClick={() => setAll(true)}>Show all {cards.length} cards</button>}
      <p className="picker-total" aria-hidden="true"><span>{r.offer.storeName}, after rewards</span> <b className="num">{money(r.finalPrice)}</b></p>
      <p className="muted small">Saved in this browser only. We never ask for card numbers.</p>
    </div>
  );
}

/**
 * The product's Google Shopping thumbnail. It loads through this site's own image route,
 * so a visitor's browser never contacts Google for it.
 */
export function ProductPhoto({ src }: { src: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="photo">
      {broken ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
        </svg>
      ) : (
        <img src={`/_next/image?url=${encodeURIComponent(src)}&w=256&q=75`} alt="" width={72} height={72} onError={() => setBroken(true)} />
      )}
    </span>
  );
}
