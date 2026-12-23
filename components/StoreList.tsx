"use client";

import { useState } from "react";
import type { Confidence, Store } from "@/lib/types";
import { Freshness } from "./Freshness";
import { SearchIcon, StoreLogo } from "./parts";

export interface StoreRow {
  store: Store;
  pct: number;
  was?: number;
  someOnly: boolean;
}

export default function StoreList({ rows, checked, freshDays, built }: { rows: StoreRow[]; checked: string; freshDays: number; built: Confidence }) {
  const [find, setFind] = useState("");
  const [sort, setSort] = useState<"rate" | "name">("rate");

  const term = find.trim().toLowerCase();
  const byName = (a: StoreRow, b: StoreRow) => a.store.name.localeCompare(b.store.name);
  const shown = rows
    .filter((r) => !term || r.store.name.toLowerCase().includes(term) || r.store.aliases.some((a) => a.includes(term)))
    .sort((a, b) => (sort === "rate" ? b.pct - a.pct || byName(a, b) : byName(a, b)));
  const paying = shown.filter((r) => r.pct > 0);
  const none = shown.filter((r) => r.pct === 0);

  return (
    <section className="band sl">
      <div className="sl-head">
        <h1>Cash back by store</h1>
        <p className="lede">What Rakuten pays at {rows.length} stores. Open one to see what earns nothing and which card to use.</p>
        <Freshness checked={checked} freshDays={freshDays} what="Rates" built={built} />
      </div>

      <div className="sl-tools">
        <div className="sl-find">
          <SearchIcon />
          <input id="find-store" type="search" aria-label="Find a store" placeholder="Find a store" autoComplete="off" value={find} onChange={(e) => setFind(e.target.value)} />
        </div>
        <div className="seg" role="group" aria-label="Sort stores">
          <button type="button" aria-pressed={sort === "rate"} onClick={() => setSort("rate")}>Highest rate</button>
          <button type="button" aria-pressed={sort === "name"} onClick={() => setSort("name")}>A to Z</button>
        </div>
      </div>

      <p className="sr-only" role="status">{shown.length} stores shown</p>

      {paying.length > 0 && <Group title="Paying cash back" rows={paying} />}
      {none.length > 0 && <Group title="Nothing on Rakuten" hint="Your card still earns here." rows={none} />}
      {shown.length === 0 && (
        <div className="sl-empty">
          <h2>We haven&apos;t checked that store.</h2>
          <p className="muted">You can still search a product. Stores we don&apos;t know show no Rakuten rate.</p>
          <a className="btn primary" href="/app">Search a product</a>
        </div>
      )}
    </section>
  );
}

function Group({ title, hint, rows }: { title: string; hint?: string; rows: StoreRow[] }) {
  return (
    <div className="sl-group">
      <div className="sl-group-head">
        <h2>{title}</h2>
        <span className="muted">{hint ? `${rows.length} stores. ${hint}` : `${rows.length} ${rows.length === 1 ? "store" : "stores"}`}</span>
      </div>
      <ul className="sl-grid">
        {rows.map(({ store, pct, was, someOnly }) => (
          <li key={store.id}>
            <a href={`/stores/${store.id}`}>
              <StoreLogo store={store} name={store.name} />
              <span className="grow">
                <span className="sl-name">{store.name}</span>
                {someOnly && <span className="muted small">Some products only</span>}
              </span>
              <span className={`sl-rate num${pct ? "" : " zero"}`}>
                {pct}%
                {was !== undefined && <span className="sl-was">was {was}%</span>}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
