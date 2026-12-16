"use client";

import { useEffect, useState } from "react";
import { money, reducedMotion } from "./parts";

/* A hang tag whose price drops one layer at a time, then loops to the next product. */
const TAGS = [
  { name: "AirPods Pro 2", store: "Best Buy", start: 249, layers: [["Store sale", "20%", 50], ["Rakuten", "1%", 1.99], ["Your card", "3%", 5.97]] as const },
  { name: "Dyson V15 Detect", store: "The Home Depot", start: 749.99, layers: [["Store sale", "13%", 100], ["Rakuten", "1%", 6.5], ["Your card", "5%", 32.5]] as const },
  { name: "MacBook Air 13", store: "Amazon", start: 999, layers: [["Store sale", "15%", 150], ["Rakuten", "0%", 0], ["Prime Visa", "5%", 42.45]] as const },
];

export function PriceTag() {
  const [i, setI] = useState(0);
  const [step, setStep] = useState(reducedMotion() ? 3 : 0);
  useEffect(() => {
    if (reducedMotion()) return;
    const t = setInterval(() => {
      setStep((s) => {
        if (s < 4) return s + 1;
        setI((x) => (x + 1) % TAGS.length);
        return 0;
      });
    }, 1100);
    return () => clearInterval(t);
  }, []);
  const tag = TAGS[i];
  const shown = Math.min(step, 3);
  const price = tag.start - tag.layers.slice(0, shown).reduce((a, l) => a + l[2], 0);

  return (
    <div className="tag-stage" aria-label={`Example: ${tag.name} drops from ${money(tag.start)} to ${money(price)}`}>
      <div className="string" aria-hidden="true" />
      <div className="hangtag" key={i}>
        <span className="hole" aria-hidden="true" />
        <div className="tag-store">{tag.store}</div>
        <div className="tag-name">{tag.name}</div>
        <div className="tag-was">{shown > 0 && <s>{money(tag.start)}</s>}</div>
        <div className={`tag-price${shown === 3 ? " final" : ""}`} key={shown}>{money(price)}</div>
        <ul className="tag-layers">
          {tag.layers.map((l, j) => (
            <li key={l[0]} className={j < shown ? "on" : ""}>
              <span>{l[0]} <b>{l[1]}</b></span>
              <span className="amt">{l[2] ? `-${money(l[2])}` : "none"}</span>
            </li>
          ))}
        </ul>
        {shown === 3 && <div className="tag-stamp">Real price</div>}
      </div>
      <p className="tag-note">Sample prices</p>
    </div>
  );
}

/* The pipeline: what is code, what is data, and the one small job the AI does. */
const NODES = [
  { t: "Your search", d: "A product name or a link. Nothing else.", kind: "you" },
  { t: "Store prices", d: "Google Shopping offers from US stores, with the time we fetched them.", kind: "data" },
  { t: "Rakuten rates", d: "Our hand-checked table. A store we do not know shows 0%, never a guess.", kind: "data" },
  { t: "Card rates", d: "Issuers' published rates for 23 cards. Yours, if you pick them.", kind: "data" },
  { t: "The math", d: "Plain code adds it up. The AI never touches a number.", kind: "code" },
  { t: "AI note", d: "Claude writes one line on how to get the price.", kind: "ai" },
  { t: "Number check", d: "Every $ and % in that line must match our data, or the line is dropped.", kind: "guard" },
];

export function HowItChecks() {
  return (
    <section className="band checks-band" id="how">
      <div className="checks-head">
        <div>
          <span className="eyebrow">AI guardrails</span>
          <h2>How every answer is <em>checked</em></h2>
          <p>Numbers come from data. The AI only writes words, and a guard checks those words before you see them.</p>
        </div>
        <div className="bigstat" aria-label="Zero numbers are written by the AI, by design">
          <b>0</b>
          <span>numbers written by the AI. By design.</span>
        </div>
      </div>
      <ol className="pipe">
        {NODES.map((n, i) => (
          <li key={n.t} className={`node ${n.kind}`}>
            <span className="node-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            <span className="node-kind">{n.kind === "ai" ? "AI" : n.kind === "guard" ? "Guardrail" : n.kind === "code" ? "Code" : n.kind === "you" ? "You" : "Data"}</span>
            <h3>{n.t}</h3>
            <p>{n.d}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FAILS = [
  { t: "The product is unclear", d: "\"iPhone\" could be six phones. We ask which one instead of picking for you." },
  { t: "Nothing is found", d: "We say so, suggest a fuller name, and let you paste the product link." },
  { t: "The price source is down", d: "We show no prices at all rather than old or invented ones, with a retry." },
  { t: "A store is not in our Rakuten table", d: "It shows 0% with a \"Not in our data\" label and a link to check Rakuten yourself." },
  { t: "The AI writes a wrong number", d: "The guard catches it, drops the AI line and shows a plain sentence built from the data." },
  { t: "Prices are hours old", d: "We show how old they are and offer a refresh before you buy." },
];

export function WhenItFails() {
  return (
    <section className="band fails-band">
      <span className="eyebrow">Failure states</span>
      <h2>When something goes wrong, <em>you will know</em></h2>
      <ul className="fails">
        {FAILS.map((f) => (
          <li key={f.t}>
            <h3>{f.t}</h3>
            <p>{f.d}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
