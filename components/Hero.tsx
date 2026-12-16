"use client";

import { useState } from "react";
import { money } from "./parts";
import type { SearchResponse, StackedOffer } from "@/lib/types";

/*
 * Pattern borrowed from Astryx "ai-chat-landing": one composer, then a few
 * category toggles that swap a small set of suggestion cards. Fewer choices
 * at once (Hick), and a starting point so nobody faces a blank box (Tesler).
 */
const GROUPS = [
  { key: "audio", label: "Headphones", items: [
    { q: "AirPods Pro", body: "Noise-canceling earbuds" },
    { q: "Sony WH-1000XM5", body: "Over-ear headphones" },
  ] },
  { key: "tech", label: "Laptops and phones", items: [
    { q: "MacBook Air", body: "13 inch laptop" },
    { q: "iPhone 16 Pro", body: "Phone, unlocked" },
  ] },
  { key: "home", label: "Home and shoes", items: [
    { q: "Dyson V15", body: "Cordless vacuum" },
    { q: "Nike Pegasus", body: "Running shoes" },
  ] },
] as const;

export function Suggestions({ go }: { go: (q: string) => void }) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]["key"]>("audio");
  const active = GROUPS.find((g) => g.key === group)!;
  return (
    <div className="sugg">
      <div className="sugg-tabs" role="group" aria-label="Example products by type">
        {GROUPS.map((g) => (
          <button key={g.key} type="button" aria-pressed={g.key === group} onClick={() => setGroup(g.key)}>{g.label}</button>
        ))}
      </div>
      <div className="sugg-cards" key={group}>
        {active.items.map((it) => (
          <button key={it.q} type="button" className="sugg-card" onClick={() => go(it.q)}>
            <b>{it.q}</b>
            <span>{it.body}</span>
            <i aria-hidden>→</i>
          </button>
        ))}
      </div>
    </div>
  );
}

/*
 * Pattern borrowed from Astryx "ChatToolCalls": many steps collapse into one
 * summary that shows the latest step, and opening it shows every step.
 * Built on <details>, so it works without JavaScript.
 */
export function WorkTrail({ data, best, invented }: { data: SearchResponse; best: StackedOffer; invented: number }) {
  const stores = new Set(data.results.map((r) => r.offer.storeName)).size;
  const steps = [
    { t: `Read "${data.query}" as one product`, s: "Your search" },
    { t: `Found ${stores} store prices`, s: data.sources.prices.name },
    { t: `Matched Rakuten at ${best.offer.storeName}: ${best.rakuten.pct}%`, s: data.sources.rakuten.name },
    { t: best.card ? `Picked ${best.card.card.name}: ${best.card.pct}% back` : "No card picked", s: data.sources.cards.name },
    { t: `Added it up: ${money(best.finalPrice)}`, s: "Our code, not the AI" },
    { t: `Checked the AI note: ${invented} numbers invented`, s: "Number check" },
  ];
  const last = steps[steps.length - 1];
  return (
    <details className="trail">
      <summary>
        <span className="trail-ok" aria-hidden>✓</span>
        <span className="trail-last">{last.t}</span>
        <span className="trail-count">{steps.length} steps</span>
      </summary>
      <ol>
        {steps.map((st, i) => (
          <li key={i}><span className="trail-n">{String(i + 1).padStart(2, "0")}</span><span>{st.t}</span><em>{st.s}</em></li>
        ))}
      </ol>
    </details>
  );
}
