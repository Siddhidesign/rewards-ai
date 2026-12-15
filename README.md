# Rewards

An open website that shows the **real price** of a product before you buy: the best store price, minus Rakuten cash back, minus what the best card earns at that store. No sign-up, no card details. Cards a visitor picks are saved only in their browser.

Built by Siddhi Manche as a live product: design, code, data sources and AI limits in one place.

## How it works

| Piece | Source | File |
|---|---|---|
| Store prices | Google Shopping via SerpApi (cached 6 hours). Without a key the site runs on labeled sample prices. | `lib/prices.ts`, `lib/demo.ts` |
| Rakuten cash back | Hand-kept table of store base rates (no public Rakuten API) | `data/stores.ts` |
| Best card | Published earn rates for popular US cards, points at 1 cent | `data/cards.ts` |
| One real price | Store price - Rakuten $ - card $, sorted cheapest first | `lib/stack.ts` |
| AI note | Claude writes a short "how to get this price" line from our numbers only. If it writes any $ or % we did not give it, the site shows a plain template instead. | `app/api/explain/route.ts`, `lib/explain.ts` |

## Run it

```bash
npm install
cp .env.example .env.local   # keys are optional
npm run dev                  # http://localhost:3000
npm test                     # stacking math and the AI number check
```

## Deploy (free)

1. Sign in at vercel.com with GitHub and choose **Add New > Project**, then import this repo. Keep the defaults and press Deploy.
2. Optional keys in **Settings > Environment Variables**: `SERPAPI_KEY` for live prices (free plan, 250 searches a month), `ANTHROPIC_API_KEY` for the AI note, `CLAUDE_MODEL` to change the model.

## Before launch

- Verify every card in `data/cards.ts` against the issuer's site and set `CARDS_AS_OF`.
- Open each Rakuten link in `data/stores.ts`, copy the current base rate and set `RAKUTEN_AS_OF`.
- Rates change, so repeat the Rakuten check weekly.

Not financial advice. Rates and prices change; always confirm before you buy.
