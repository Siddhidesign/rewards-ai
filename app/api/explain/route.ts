import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { templateExplanation, usesOnlyKnownNumbers } from "@/lib/explain";
import type { StackedOffer } from "@/lib/types";

const SYSTEM = `You explain a shopping result on a price-comparison site in plain, friendly English.
Write one or two short sentences (under 45 words) telling the shopper how to get the final price and why this card wins at this store.
Use only the numbers given to you, written exactly as given. Never add, estimate or round any number.
Do not give financial advice or tell anyone to open a new card. No markdown, no emojis, no dashes.`;

export async function POST(req: Request) {
  const s = (await req.json()) as StackedOffer;
  const fallback = templateExplanation(s);
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ text: fallback, source: "template" });

  const facts = {
    store: s.offer.storeName,
    product: s.offer.title,
    store_price: s.offer.price.toFixed(2),
    rakuten_percent: s.rakuten.pct,
    rakuten_dollars: s.rakuten.dollars.toFixed(2),
    card: s.card?.card.name ?? null,
    card_percent: s.card?.pct ?? null,
    card_dollars: s.card?.dollars.toFixed(2) ?? null,
    card_condition: s.card?.note ?? null,
    final_price: s.finalPrice.toFixed(2),
  };

  try {
    const client = new Anthropic();
    const response = await client.beta.messages.create({
      model: process.env.CLAUDE_MODEL || "claude-opus-5-5",
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{ role: "user", content: JSON.stringify(facts) }],
    });
    if (response.stop_reason === "refusal") return NextResponse.json({ text: fallback, source: "template" });
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    // Guardrail: if the model wrote any number we did not give it, show the template instead.
    if (!text || !usesOnlyKnownNumbers(text, s)) return NextResponse.json({ text: fallback, source: "template" });
    return NextResponse.json({ text, source: "ai" });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) console.warn("Claude rate limited");
    else if (err instanceof Anthropic.APIError) console.warn(`Claude API error ${err.status}`);
    else console.warn("Explain failed", err);
    return NextResponse.json({ text: fallback, source: "template" });
  }
}
