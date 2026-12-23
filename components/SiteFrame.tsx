import { Logo } from "./parts";

/** Where to report a wrong price or ask about privacy. */
export const CONTACT = "https://github.com/siddhidesign/rewards-ai/issues";

export const DISCLAIMER =
  "A guide for before you buy. Prices, cash back and card rates change often, so confirm with the store, Rakuten and your card issuer. Prices are before tax and shipping. Not financial advice. Rewards is not affiliated with Rakuten, these stores or any card issuer.";

export function FooterLinks() {
  return (
    <span className="footer-links">
      <a href="/stores">Stores</a>
      <a href="/privacy">Privacy</a>
      <a href={CONTACT} target="_blank" rel="noopener noreferrer">Report a wrong price</a>
    </span>
  );
}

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
        {DISCLAIMER} Our Rakuten links carry no referral code. <FooterLinks />
      </p>
    </footer>
  );
}
