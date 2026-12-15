import { cards } from "@/data/cards";
import { DEMO_EXAMPLES } from "@/lib/demo";
import SearchApp from "./search-app";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Know the real price before you buy.</h1>
        <p>
          Search any product. We stack the best store price, Rakuten cash back and the card that earns the most
          into one number. Free, no sign-up, no card details.
        </p>
      </section>
      <SearchApp
        cards={cards.map((c) => ({ id: c.id, name: c.name }))}
        examples={DEMO_EXAMPLES}
      />
    </>
  );
}
