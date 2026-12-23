"use client";

import { useEffect, useState } from "react";
import type { StoreTerms } from "@/data/stores";
import { rankCards } from "@/lib/stack";
import type { Store } from "@/lib/types";
import { CardArt, money } from "./parts";

const TOP = 4;
/** The example order the page adds up. */
const ORDER = 100;

/** Cards picked in the price finder. They live only in this browser. */
function useMyCards(): string[] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem("rewards.myCards") ?? "[]");
      if (Array.isArray(v)) setIds(v.filter((x): x is string => typeof x === "string"));
    } catch {}
  }, []);
  return ids;
}

/** Rakuten plus card on an example order, as the same three cards the home page stacks. */
export function StoreStack({ store, terms }: { store: Store; terms: StoreTerms }) {
  const mine = useMyCards();
  const ranked = rankCards(store.category, store.refuses, mine);
  const own = ranked.find((c) => mine.includes(c.card.id));
  const best = own ?? ranked[0];
  const saved = (ORDER * (terms.pct + best.pct)) / 100;
  return (
    <div className="sp-stack">
      <div className={`sp-tile ${terms.pct ? "mint" : "off"}`}>
        <span className="sp-tile-top"><span>Rakuten cash back</span>{terms.was !== undefined && <span className="sp-tag">Was {terms.was}%</span>}</span>
        <b className="num">{terms.pct}%</b>
        <span>{terms.pct ? (terms.someOnly ? "On some products only" : "On most products") : `Rakuten pays nothing at ${store.name}`}</span>
      </div>
      <div className="sp-tile coral">
        <span className="sp-tile-top"><span>{own ? "Your best card" : "Best card"}</span></span>
        <b className="num">{best.pct}%</b>
        <span>{best.card.name}</span>
      </div>
      <div className="sp-tile dark">
        <span className="sp-tile-top"><span>A {money(ORDER).replace(".00", "")} order, after rewards</span></span>
        <b className="num">{money(ORDER - saved)}</b>
        <span>{terms.pct ? (terms.someOnly ? "If the product earns, using both" : "Using both") : "Using the card"}</span>
      </div>
    </div>
  );
}

export function StoreCards({ store }: { store: Store }) {
  const mine = useMyCards();
  const [all, setAll] = useState(false);
  const ranked = rankCards(store.category, store.refuses, mine);
  const list = all ? ranked : ranked.filter((c, i) => i < TOP || mine.includes(c.card.id));
  return (
    <>
      <ul className="sp-card-list">
        {list.map(({ card, pct, note }) => (
          <li key={card.id}>
            <CardArt card={card} />
            <span className="grow">
              <span className="strong">{card.name}</span>
              {mine.includes(card.id) && <span className="tag good sp-own">Yours</span>}
              <span className="muted small sp-cond">{note ? note.charAt(0).toUpperCase() + note.slice(1) : card.currency === "points" ? "In points, counted at 1 cent each" : "On every purchase"}</span>
            </span>
            <b className="num">{pct}%</b>
          </li>
        ))}
      </ul>
      <div className="sp-more">
        {!all && list.length < ranked.length && <button type="button" className="btn" onClick={() => setAll(true)}>Show all {ranked.length} cards</button>}
        {!mine.length && <span className="muted small">Pick your cards once in the <a href="/app">price finder</a> and we&apos;ll mark them here.</span>}
      </div>
    </>
  );
}
