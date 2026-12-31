import type { Dashboard } from "../../api/types";
import { formatUsdShort, plural } from "../../lib/format";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** The serif line under the greeting. */
export function overdueLine(overdue: number): string {
  if (overdue === 0) return "Nothing is overdue. Here is what comes next.";
  const n = overdue <= 10 ? WORDS[overdue] : String(overdue);
  return `${n} follow-up${overdue === 1 ? " is" : "s are"} overdue. Here is what needs you first.`;
}

export interface FunnelBar {
  stage: string;
  value: number;
  count: number;
  /** 0 to 100, relative to the first bar */
  width: number;
  label: string;
}

/** The funnel arrives cumulative from the server (deals at that stage or later, Lost excluded). */
export function funnelBars(funnel: Dashboard["funnel"]): FunnelBar[] {
  const max = Math.max(...funnel.map((f) => f.value), 0);
  return funnel.map((f) => ({
    stage: f.stage,
    value: f.value,
    count: f.count,
    width: max ? (f.value / max) * 100 : 0,
    label: `${formatUsdShort(f.value)} · ${plural(f.count, "deal")}`,
  }));
}

export function wonSummary(funnel: Dashboard["funnel"]): string {
  const first = funnel[0];
  const won = funnel[funnel.length - 1];
  if (!first || !won || first.count === 0) return "";
  return `${won.count} of ${first.count} deals reached Won.`;
}
