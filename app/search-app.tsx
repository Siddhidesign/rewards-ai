"use client";

import { useEffect, useState } from "react";
import type { SearchResponse, StackedOffer } from "@/lib/types";

const STORAGE_KEY = "rewards.myCards";
const money = (n: number) => `$${n.toFixed(2)}`;

interface Props {
  cards: { id: string; name: string }[];
  examples: string[];
}

export default function SearchApp({ cards, examples }: Props) {
  const [query, setQuery] = useState("");
  const [myCards, setMyCards] = useState<string[]>([]);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Cards a visitor picks stay in their own browser only.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setMyCards(saved.filter((x) => typeof x === "string"));
    } catch {}
  }, []);

  function toggleCard(id: string) {
    const next = myCards.includes(id) ? myCards.filter((c) => c !== id) : [...myCards, id];
    setMyCards(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (data) void search(data.query, next);
  }

  async function search(q: string, cardIds = myCards) {
    const term = q.trim();
    if (!term) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q: term, cards: cardIds.join(",") });
      const res = await fetch(`/api/search?${params}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      setData(body as SearchResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void search(query);
        }}
      >
        <input
          id="q"
          aria-label="Product to search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try AirPods Pro, Dyson V15, MacBook Air"
          autoComplete="off"
          enterKeyHint="search"
        />
        <button className="btn" disabled={loading || !query.trim()}>
          {loading ? "Checking..." : "Find my price"}
        </button>
      </form>

      <div className="examples">
        <span>Try:</span>
        {examples.map((ex) => (
          <button
            key={ex}
            type="button"
            className="chip"
            onClick={() => {
              setQuery(ex);
              void search(ex);
            }}
          >
            {ex}
          </button>
        ))}
      </div>

      <details className="cards-panel">
        <summary>
          {myCards.length ? `Using your ${myCards.length} card${myCards.length > 1 ? "s" : ""}` : "Pick the cards you have (optional)"}
        </summary>
        <p className="hint">
          Without cards, we show the best card on the market for each store. Your picks are saved only in this
          browser.
        </p>
        <div className="cards-grid">
          {cards.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={myCards.includes(c.id)}
              onClick={() => toggleCard(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </details>

      {error && <p className="notice error" role="alert">{error}</p>}

      {data && (
        <section aria-live="polite">
          {data.mode === "demo" && (
            <p className="notice demo">
              Sample prices for the demo. Live store prices turn on when a price source is connected.
            </p>
          )}
          {data.message && <p className="notice demo">{data.message}</p>}
          <div className="results">
            {data.results.map((r, i) => (
              <ResultCard key={`${r.offer.storeName}-${i}`} r={r} best={i === 0} usingMyCards={myCards.length > 0} />
            ))}
          </div>
          {data.results.length > 0 && <p className="ai-tag">{data.dataAsOf}</p>}
        </section>
      )}
    </>
  );
}

function ResultCard({ r, best, usingMyCards }: { r: StackedOffer; best: boolean; usingMyCards: boolean }) {
  return (
    <article className={`result${best ? " best" : ""}`}>
      <div className="result-top">
        <div className="store">
          {r.offer.storeName}
          {best && <span className="badge">Lowest real price</span>}
        </div>
        <div className="final" aria-label={`Real price ${money(r.finalPrice)}`}>{money(r.finalPrice)}</div>
      </div>
      <div className="title">{r.offer.title}</div>
      <ul className="lines">
        <li>
          <span>Store price</span>
          <span>{money(r.offer.price)}</span>
        </li>
        <li>
          <span>
            Rakuten <span className="pct">{r.rakuten.pct}%</span>
            {r.rakuten.pct === 0 && <span className="sub">No Rakuten cash back at this store</span>}
          </span>
          {r.rakuten.pct > 0 ? <span className="save">-{money(r.rakuten.dollars)}</span> : <span className="none">None</span>}
        </li>
        {r.card && (
          <li>
            <span>
              {r.card.card.name} <span className="pct">{r.card.pct}%</span>
              <span className="sub">
                {usingMyCards ? "Your best card here" : "Best card on the market here"}
                {r.card.note ? `, ${r.card.note}` : ""}
              </span>
            </span>
            <span className="save">-{money(r.card.dollars)}</span>
          </li>
        )}
      </ul>
      {best && <Steps r={r} />}
    </article>
  );
}

function Steps({ r }: { r: StackedOffer }) {
  const [text, setText] = useState<string | null>(null);
  const [source, setSource] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    setText(null);
    fetch("/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(r),
    })
      .then((res) => res.json())
      .then((b) => {
        if (!cancelled) {
          setText(b.text);
          setSource(b.source);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [r]);

  return (
    <div className="steps">
      <p>{text ?? "Working out the steps..."}</p>
      <ol>
        {r.rakuten.pct > 0 && (
          <li>
            Open{" "}
            <a href={r.rakuten.url} target="_blank" rel="noopener noreferrer">
              Rakuten for {r.offer.storeName}
            </a>{" "}
            and activate cash back.
          </li>
        )}
        <li>
          Buy at{" "}
          <a href={r.offer.url} target="_blank" rel="noopener noreferrer">
            {r.offer.storeName}
          </a>
          {r.rakuten.pct > 0 ? " in the same tab." : "."}
        </li>
        {r.card && <li>Pay with your {r.card.card.name}.</li>}
      </ol>
      {source === "ai" && <p className="ai-tag">Written by AI from the numbers above.</p>}
      {r.card?.card.caveat && <p className="ai-tag">{r.card.card.caveat}</p>}
    </div>
  );
}
