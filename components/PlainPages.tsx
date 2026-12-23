import { SearchIcon } from "./parts";
import { EMAIL } from "./SiteFrame";

/** What each part of the site sends or keeps. Update this when a data flow changes. */
export function PrivacyPage() {
  return (
    <article className="band doc">
      <h1>Privacy</h1>
      <p className="lede">No account, no card numbers, no ads and no tracking cookies. Here is what does leave your browser, and who sees it.</p>
      <p className="muted small">Last updated December 23, 2026</p>

      <h2>What stays in your browser</h2>
      <p>The cards you tick and your savings tally are saved in this browser only. We never receive the list. Clearing this site&rsquo;s data in your browser deletes both.</p>

      <h2>What leaves it</h2>
      <ul className="doc-list">
        <li><b>Your search</b><span>The product you type goes to our server and on to SerpApi, which looks up Google Shopping prices. SerpApi keeps searches for up to 31 days. We keep the prices for a few hours so repeat searches are free.</span></li>
        <li><b>The winning result</b><span>To write the short note under a result, we send Anthropic the product, the store, the prices and the name of the one winning card. Not your card list, and nothing about who you are.</span></li>
        <li><b>Your internet address</b><span>Our server holds your IP address in memory to limit how many searches and notes one visitor can use a day. We do not save it to a database.</span></li>
        <li><b>Hosting logs</b><span>Vercel hosts this site and logs requests, including IP addresses and the page address, which contains your search.</span></li>
        <li><b>Emails you send us</b><span>If you write to us, we get your email address and what you wrote. Our inbox is on Gmail, so Google holds it too. We use it only to answer you and fix the site.</span></li>
        <li><b>Fonts</b><span>The typeface loads from Google Fonts, so Google sees your IP address when a page opens.</span></li>
      </ul>

      <h2>Links to other sites</h2>
      <p>Store, Rakuten and card links open those companies&rsquo; own sites, where their privacy policies apply. Our links carry no referral code.</p>

      <h2>Questions</h2>
      <p>
        Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. You can also ask us to delete your emails.
      </p>
    </article>
  );
}

export function LostPage() {
  return (
    <section className="band lost">
      <h1>This page isn&rsquo;t here.</h1>
      <p className="lede">The link may be old, or the store isn&rsquo;t on our list yet. Search for the product instead.</p>
      <form action="/app" role="search">
        <div className="search">
          <SearchIcon />
          <input name="q" aria-label="Product name" placeholder="Product name" autoComplete="off" enterKeyHint="search" required />
          <button className="btn primary">Find my price</button>
        </div>
      </form>
      <p><a href="/stores">See every store</a> or <a href="/">go to the home page</a>.</p>
    </section>
  );
}
