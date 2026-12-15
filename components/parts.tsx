"use client";

import { useEffect, useRef, useState } from "react";
import type { Card, Confidence, Store } from "@/lib/types";

export const money = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts from one amount to another, for the moment the real price lands. */
export function CountTo({ from, to, ms = 900 }: { from: number; to: number; ms?: number }) {
  const [v, setV] = useState(reducedMotion() ? to : from);
  const raf = useRef(0);
  useEffect(() => {
    if (reducedMotion()) return setV(to);
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      const e = 1 - (1 - p) ** 3;
      setV(from + (to - from) * e);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [from, to, ms]);
  return <>{money(v)}</>;
}

export function StoreLogo({ store, name, size = 44 }: { store: Store | null; name: string; size?: number }) {
  const b = store?.brand ?? { bg: "var(--chip)", fg: "var(--ink)", mark: name.slice(0, 1).toUpperCase() };
  return (
    <span className="logo" style={{ background: b.bg, color: b.fg, width: size, height: size }}>
      {b.mark || <AppleMark />}
    </span>
  );
}

export function CardArt({ card }: { card: Card }) {
  const [a, b] = card.art ?? ["#333", "#666"];
  return (
    <span className="card-art" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      <span className="chip-mark" />
    </span>
  );
}

const CONF: Record<Confidence, { label: string; cls: string }> = {
  verified: { label: "Verified", cls: "ok" },
  estimate: { label: "Estimate", cls: "est" },
  unknown: { label: "Not in our data", cls: "unk" },
};
export function ConfidenceChip({ c }: { c: Confidence }) {
  return <span className={`conf ${CONF[c].cls}`}>{CONF[c].label}</span>;
}

export function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return `${h} hour${h > 1 ? "s" : ""} ago`;
}

export const Logo = () => (
  <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="var(--brand)" />
    <path d="M10 9h8.5a4.5 4.5 0 0 1 0 9H10zM10 18v6M16 18l5.5 6" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="24.5" cy="9.5" r="2.6" fill="var(--accent)" />
  </svg>
);
export const SearchIcon = () => (
  <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" fill="none" />
    <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
export const Check = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Warn = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d="M12 8v5M12 16.5v.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);
export const Cross = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d="M7 7l10 10M17 7 7 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);
export const Arrow = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" />
  </svg>
);
export const Info = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" fill="none" />
    <path d="M12 11v5M12 8v.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
export const AppleMark = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM14.1 5.8c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z" />
  </svg>
);
