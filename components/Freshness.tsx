"use client";

import { useEffect, useState } from "react";
import type { Confidence } from "@/lib/types";
import { checkedOn, checkStatus } from "@/lib/fresh";
import { ConfidenceChip } from "./parts";

/**
 * These pages are built ahead of time, so the visitor's clock decides if a check still counts as current.
 * `built` is the status when the page was built, so the first render matches the saved HTML.
 */
export function Freshness({ checked, freshDays, what, built }: { checked: string; freshDays: number; what: string; built: Confidence }) {
  const [status, setStatus] = useState(built);
  useEffect(() => setStatus(checkStatus(checked, freshDays)), [checked, freshDays]);
  return (
    <span className="fresh">
      <ConfidenceChip c={status} /> <span className="muted small">{what} {checkedOn(checked)}</span>
    </span>
  );
}
