import { Logo } from "./parts";

/** Nav and footer for pages around the tool. */
export function SiteNav() {
  return (
    <header className="nav band site-nav">
      <a href="/" className="brand" aria-label="Rewards home"><Logo />Rewards</a>
      <nav className="nav-right" aria-label="Main">
        <a href="/stores" className="nav-link">Stores</a>
        <a href="/#how" className="nav-link hide-sm">How it works</a>
        <a href="/app" className="btn primary nav-cta">Find my price</a>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="band footer">
      <div className="brand small"><Logo /> Rewards</div>
      <p>
        A guide for before you buy. Cash back and card rates change often, so confirm with the store, Rakuten and your card issuer. Our
        Rakuten links carry no referral code. We are not affiliated with these stores. Not financial advice.
      </p>
    </footer>
  );
}
