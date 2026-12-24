"use client";

import { useEffect, useState } from "react";
import type { Explanation, SearchResponse } from "@/lib/types";
import { Check, Cross, StoreLogo, timeAgo, Warn } from "./parts";
import { findStore } from "@/data/stores";

type Status = "ok" | "warn" | "bad" | "wait" | "info";

/** The guardrail panel: what was checked for this answer, and how sure we are. */
export function ChecksPanel({ data, note }: { data: SearchResponse; note: Explanation | null }) {
  const s = data.sources;
  const unknown = data.results.filter((r) => r.rakuten.status === "unknown").length;
  const rows: { st: Status; t: string; d: string }[] = [
    {
      st: s.prices.live ? (data.stale ? "warn" : "ok") : "warn",
      t: `Prices from ${data.storesChecked} stores`,
      d: `${s.prices.name}, fetched ${timeAgo(s.prices.fetchedAt)}.${s.prices.live ? "" : " These are samples, not live prices."}`,
    },
    {
      st: unknown ? "warn" : s.rakuten.status === "verified" ? "ok" : "warn",
      t: `Rakuten rates for ${data.results.length - unknown} of ${data.results.length} stores`,
      d: `${unknown ? `${unknown} not in our table, shown as 0% instead of a guess. ` : ""}${s.rakuten.name}, ${s.rakuten.asOf}.`,
    },
    { st: s.cards.status === "verified" ? "ok" : "warn", t: `${s.cards.count} cards compared`, d: `${s.cards.name}, ${s.cards.asOf}.` },
    { st: "ok", t: "Math done in code", d: "The AI never does the math. It only writes the note." },
    note
      ? note.source === "ai"
        ? { st: "ok", t: "AI note passed the number check", d: `${note.check?.checked ?? 0} figures checked, none made up.` }
        : note.check?.invented.length
          ? { st: "bad", t: "AI note rejected", d: `It said ${note.check.invented.join(", ")}, which is not in our data. You see a plain note instead.` }
          : { st: "warn", t: "Plain note shown", d: note.check?.reason ? `${note.check.reason}, so the note is built from the data.` : "Built straight from the data." }
      : { st: "wait", t: "Checking the AI note", d: "Comparing its numbers with ours." },
    { st: "info", t: "Not included", d: "Tax, shipping and offers targeted to your own account." },
  ];
  return (
    <section className="panel checks">
      <h2 className="panel-title">How this answer was checked</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.t}>
            <span className={`st ${r.st}`}>{r.st === "ok" ? <Check size={14} /> : r.st === "bad" ? <Cross size={14} /> : r.st === "warn" ? <Warn size={14} /> : r.st === "info" ? <span className="dash" /> : <span className="spin" />}</span>
            <div>
              <div className="strong">{r.t}</div>
              <div className="muted small">{r.d}</div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STEPS = [
  "Reading your search",
  "Asking Google Shopping for offers",
  "Matching Rakuten rates",
  "Comparing card rates",
  "Doing the math in code",
  "Writing a note, then checking its numbers",
];
const STORES = ["Best Buy", "Amazon", "Target", "Walmart", "Apple", "Macy's", "The Home Depot"];

/** Loading: a live log of what is happening, so the wait is never a dead screen. */
export function WorkingLog({ query }: { query: string }) {
  const [n, setN] = useState(1);
  useEffect(() => {
    setN(1);
    const t = setInterval(() => setN((x) => Math.min(STEPS.length, x + 1)), 380);
    return () => clearInterval(t);
  }, [query]);
  return (
    <div className="log" role="status" aria-live="polite">
      <div className="log-head">
        <span className="pulse" aria-hidden="true" />
        Finding the price of <b>{query}</b>
      </div>
      <ol>
        {STEPS.slice(0, n).map((s, i) => (
          <li key={s} className={i < n - 1 ? "done" : "now"}>
            <span className="st ok">{i < n - 1 ? <Check size={12} /> : <span className="spin" />}</span>
            {s}
            {i === 1 && n > 2 && (
              <span className="log-stores">
                {STORES.map((st, j) => (
                  <span key={st} style={{ animationDelay: `${j * 60}ms` }}>
                    <StoreLogo store={findStore(st)} name={st} size={22} />
                  </span>
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
      <div className="log-skel">
        <span className="line-skel w40" />
        <span className="line-skel" />
        <span className="line-skel w70" />
      </div>
    </div>
  );
}
