"use client";

import { useEffect, useRef, useState } from "react";
import { cards } from "@/data/cards";
import { findStore, RAKUTEN_CHECKED, stores } from "@/data/stores";
import { checkedOn } from "@/lib/fresh";
import { bestCard, stackOffer } from "@/lib/stack";
import type { StackedOffer } from "@/lib/types";
import { CardArt, CountTo, money, StoreLogo } from "./parts";

/**
 * Scroll story: the left column tells the three savings one at a time while the sticky
 * price on the right drops with each one. Without JavaScript it shows the final price.
 */
export function PriceDrop({ best }: { best: StackedOffer }) {
  const tag = best.offer.listPrice ?? best.offer.price;
  const sale = tag - best.offer.price;
  const steps = [
    { k: "tag", kicker: "Where most people stop", title: `The tag says ${money(tag)}`, body: `That is the price ${best.offer.storeName} shows before anything else. It is rarely what you have to pay.`, cut: 0 },
    { k: "sale", kicker: "Saving 1, on the store's site", title: `The sale takes off ${money(sale)}`, body: "Sales come and go. We check several stores at once so you see who has one today.", cut: sale },
    { k: "rak", kicker: "Saving 2, on Rakuten", title: `Cash back adds ${money(best.rakuten.dollars)}`, body: `Opening ${best.offer.storeName} through Rakuten first pays ${best.rakuten.pct}% back. Most people forget this step.`, cut: best.rakuten.dollars },
    { k: "card", kicker: "Saving 3, in your wallet", title: `The right card adds ${money(best.card?.dollars ?? 0)}`, body: `${best.card?.card.name} earns ${best.card?.pct}% here. A different card in the same wallet could earn less.`, cut: best.card?.dollars ?? 0 },
  ];
  const [active, setActive] = useState(steps.length - 1);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    setActive(0);
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);

  const prices = steps.map((_, i) => tag - steps.slice(0, i + 1).reduce((a, s) => a + s.cut, 0));
  const now = prices[active];
  const prev = active > 0 ? prices[active - 1] : tag;

  return (
    <div className="story">
      <ol className="story-steps">
        {steps.map((s, i) => (
          <li key={s.k} data-i={i} ref={(el) => { refs.current[i] = el; }} className={`story-step ${s.k}${i === active ? " on" : ""}${i < active ? " past" : ""}`}>
            <span className="story-kicker">{s.kicker}</span>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
          </li>
        ))}
      </ol>
      <div className="story-stage">
        <div className="story-card" aria-live="polite">
          <div className="story-top">
            <StoreLogo store={best.store} name={best.offer.storeName} size={36} />
            <div><b>{best.offer.title}</b><span>{best.offer.storeName}</span></div>
          </div>
          <div className="story-label">{active === steps.length - 1 ? "Your real price" : active === 0 ? "Price tag" : "So far"}</div>
          <div className={`story-price${active === steps.length - 1 ? " final" : ""}`}><CountTo key={active} from={prev} to={now} ms={700} /></div>
          {active > 0 && <div className="story-was"><s>{money(tag)}</s> <span>-{money(tag - now)}</span></div>}
          <div className="story-bar" aria-hidden="true">
            {steps.slice(1).map((s, i) => (
              <span key={s.k} className={`seg ${s.k}${i + 1 <= active ? " in" : ""}`} style={{ flexGrow: Math.max(s.cut, 1) }} />
            ))}
            <span className="seg rest" style={{ flexGrow: tag * 0.12 }} />
          </div>
          <ul className="story-legend">
            {steps.slice(1).map((s, i) => (
              <li key={s.k} className={i + 1 <= active ? "in" : ""}><i className={s.k} />{s.k === "sale" ? "Store sale" : s.k === "rak" ? "Rakuten" : "Card"}<b>-{money(s.cut)}</b></li>
            ))}
          </ul>
          <div className="story-dots" aria-hidden="true">{steps.map((s, i) => <i key={s.k} className={i <= active ? "on" : ""} />)}</div>
        </div>
      </div>
    </div>
  );
}

const CALC_STORES = ["bestbuy", "target", "macys", "nike", "amazon", "walmart"];

/** Live calculator using the same math as the app: pick a store, a price and your card. */
export function TryTheMath({ onOpen }: { onOpen: () => void }) {
  const [storeId, setStoreId] = useState("macys");
  const [price, setPrice] = useState(120);
  const [cardId, setCardId] = useState("citi-double-cash");
  const store = stores.find((s) => s.id === storeId)!;
  const p = Number.isFinite(price) && price > 0 ? price : 0;
  const r = stackOffer({ title: "Your item", storeName: store.name, price: p, url: "#" }, [cardId]);
  const top = bestCard(p, store.category);
  const better = top && r.card && top.card.id !== r.card.card.id && top.dollars - r.card.dollars >= 0.01 ? top : null;
  const myCard = cards.find((c) => c.id === cardId)!;

  return (
    <div className="calc">
      <div className="calc-in">
        <fieldset>
          <legend>1. Where are you buying?</legend>
          <div className="calc-stores">
            {CALC_STORES.map((id) => {
              const s = stores.find((x) => x.id === id)!;
              return (
                <label key={id} className={id === storeId ? "on" : ""}>
                  <input type="radio" name="calc-store" value={id} checked={id === storeId} onChange={() => setStoreId(id)} />
                  <StoreLogo store={findStore(s.name)} name={s.name} size={30} />
                  {s.name}
                </label>
              );
            })}
          </div>
        </fieldset>
        <label className="calc-field">
          <span>2. Price at checkout</span>
          <span className="calc-money"><b>$</b><input type="number" inputMode="decimal" min={1} step="1" value={Number.isFinite(price) ? price : ""} onChange={(e) => setPrice(parseFloat(e.target.value))} /></span>
          <input type="range" min={10} max={1500} step={5} value={Math.min(1500, p || 10)} onChange={(e) => setPrice(Number(e.target.value))} aria-label="Price slider" />
        </label>
        <label className="calc-field">
          <span>3. The card you would use</span>
          <span className="calc-select">
            <CardArt card={myCard} />
            <select value={cardId} onChange={(e) => setCardId(e.target.value)}>
              {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </span>
        </label>
      </div>
      <div className="calc-out" aria-live="polite">
        <div className="calc-row"><span>Price at {store.name}</span><b>{money(p)}</b></div>
        <div className="calc-row"><span>Rakuten {r.rakuten.pct}%</span><b className={r.rakuten.dollars ? "save" : "muted"}>{r.rakuten.dollars ? `-${money(r.rakuten.dollars)}` : store.rakutenPct === 0 ? "Not on Rakuten" : store.id === "target" ? "Some items earn 1%" : "$0.00"}</b></div>
        <div className="calc-row"><span>{r.card?.card.name} {r.card?.pct}%</span><b className="save">-{money(r.card?.dollars ?? 0)}</b></div>
        <div className="calc-total"><span>Your real price</span><b>{money(r.finalPrice)}</b></div>
        <p className="calc-kept">You keep <b>{money(r.totalSaved)}</b> that most people leave behind.</p>
        {better && (
          <div className="calc-tip">
            <CardArt card={better.card} />
            <span><b>{better.card.name}</b> earns {better.pct}% here, {money(better.dollars - (r.card?.dollars ?? 0))} more than your card.</span>
          </div>
        )}
        <button className="btn primary calc-cta" onClick={onOpen}>Check a real product</button>
        <p className="calc-note">Cash back and card rates come from our tables, {checkedOn(RAKUTEN_CHECKED)}. Some products earn less. The app adds the store sale and compares stores for you.</p>
      </div>
    </div>
  );
}
