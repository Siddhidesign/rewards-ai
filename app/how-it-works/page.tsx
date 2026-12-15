export const metadata = { title: "How it works · Rewards" };

export default function HowItWorks() {
  return (
    <article className="prose">
      <h1>How it works</h1>
      <p>
        Rewards answers one question before you check out: what will this really cost me? It adds up three things
        most people check separately.
      </p>

      <h2>1. The store price</h2>
      <p>We look up current offers for the product across US stores using Google Shopping data.</p>

      <h2>2. Rakuten cash back</h2>
      <p>
        Rakuten pays a percent back when you start your trip from its site. Rakuten has no public data feed, so we
        keep a table of rates for popular stores and link you to the live Rakuten page to confirm before you buy.
      </p>

      <h2>3. The best card for that store</h2>
      <p>
        Card issuers publish how much each card earns by type of store. We match the store to those categories and
        pick the card that earns the most. Points and miles are counted at 1 cent each. If you tell us which cards
        you have, we only pick from those. That choice is saved in your browser, never on our servers.
      </p>

      <h2>What the AI does, and what it does not</h2>
      <ul>
        <li>The AI writes the short note that explains your steps.</li>
        <li>Every price and percent comes from the data above, not from the AI.</li>
        <li>If the AI writes a number we did not give it, we throw the note away and show a plain version.</li>
      </ul>

      <h2>Honest limits</h2>
      <ul>
        <li>Prices can be a few hours old, and Rakuten rates change during sales.</li>
        <li>
          Card networks decide store categories, so a store may not count the way you expect. Walmart and Target
          usually do not count as grocery, for example.
        </li>
        <li>We cannot see offers targeted to your own account, like Amex Offers.</li>
        <li>We do not track purchases or promise payouts. This is a guide for before you buy.</li>
      </ul>
    </article>
  );
}
