import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rewards: the real price before you buy",
  description:
    "Search any product. See the store price, Rakuten cash back and the best card for it, stacked into one real price. Free, no sign-up.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="brand" aria-label="Rewards home">
            <span className="brand-mark" aria-hidden="true">R</span>
            Rewards
          </Link>
          <nav>
            <Link href="/how-it-works">How it works</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>
            Prices, cash back and card rates change often. Always confirm on the store, Rakuten and your card
            issuer before you buy. Not financial advice. We store nothing about you.
          </p>
        </footer>
      </body>
    </html>
  );
}
