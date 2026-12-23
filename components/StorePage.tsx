import { CARDS_CHECKED, CARDS_FRESH_DAYS } from "@/data/cards";
import { RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS, storeTerms } from "@/data/stores";
import { checkStatus } from "@/lib/fresh";
import type { Store } from "@/lib/types";
import { Freshness } from "./Freshness";
import { SearchIcon, StoreLogo } from "./parts";
import { StoreCards, StoreStack } from "./StoreCards";

/** Capitalises a label, but leaves names like iPhone alone. */
const cap = (s: string) => (/^[a-z][A-Z]/.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1));

export default function StorePage({ store }: { store: Store }) {
  const t = storeTerms(store);
  const pays = t.pct > 0;
  return (
    <article className="band sp">
      <nav aria-label="Back"><a className="sp-back" href="/stores">All stores</a></nav>

      <header className="sp-head">
        <StoreLogo store={store} name={store.name} size={72} />
        <div>
          <h1>{store.name}</h1>
          <Freshness checked={RAKUTEN_CHECKED} freshDays={RAKUTEN_FRESH_DAYS} what="Rakuten" built={checkStatus(RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS)} />
        </div>
        {store.rakutenUrl && (
          <a className="btn sp-go" href={store.rakutenUrl} target="_blank" rel="noopener noreferrer">Open on Rakuten</a>
        )}
      </header>

      <StoreStack store={store} terms={t} />

      <form className="sp-search" action="/app" role="search">
        <label htmlFor="sp-q">
          <span className="sp-search-t">Got a product in mind?</span>
          <span className="muted">Compare {store.name} with other stores, savings included.</span>
        </label>
        <div className="search">
          <SearchIcon />
          <input id="sp-q" name="q" placeholder="Product name" autoComplete="off" enterKeyHint="search" required />
          <button className="btn primary">Find my price</button>
        </div>
      </form>

      {pays && (
        <div className="sp-terms">
          <section aria-labelledby="sp-earns">
            <h2 id="sp-earns">What earns cash back</h2>
            <ul className="sp-rates">
              {!t.someOnly && (
                <li><span>{t.rates.length + t.nothing.length > 1 ? "Everything not listed here" : "Almost everything"}</span><b className="num">{t.pct}%</b></li>
              )}
              {t.rates.map((x) => (
                <li key={x.what}><span>{cap(x.what)}</span><b className="num">{x.pct}%</b></li>
              ))}
            </ul>
            {t.note && <p className="muted sp-note">{t.note}</p>}
          </section>
          <section aria-labelledby="sp-none">
            <h2 id="sp-none">What earns nothing</h2>
            <ul className="sp-none">
              {t.nothing.map((x) => <li key={x}>{cap(x)}</li>)}
            </ul>
            <p className="muted sp-note">Rakuten can change these. Check its page before a big purchase.</p>
          </section>
        </div>
      )}

      <section className="sp-cards" aria-labelledby="sp-cards-h">
        <div className="sp-cards-head">
          <h2 id="sp-cards-h">Best cards at {store.name}</h2>
          <Freshness checked={CARDS_CHECKED} freshDays={CARDS_FRESH_DAYS} what="Cards" built={checkStatus(CARDS_CHECKED, CARDS_FRESH_DAYS)} />
        </div>
        {store.refuses && <p className="notice">{store.name} doesn&apos;t take {store.refuses.join(" or ")} online, so those cards are left out.</p>}
        <StoreCards store={store} />
      </section>
    </article>
  );
}
