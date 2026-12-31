import type { Deal, Stage } from "../api/types";
import { STAGES } from "../api/types";
import { todayIso } from "./format";
import { isLate } from "./late";
import { isOpen, PROBABILITY } from "./stages";

export type Columns = Record<Stage, Deal[]>;

export function groupByStage(deals: Deal[]): Columns {
  const columns = Object.fromEntries(STAGES.map((s) => [s, [] as Deal[]])) as Columns;
  for (const d of deals) columns[d.stage].push(d);
  for (const s of STAGES) columns[s].sort((a, b) => a.position - b.position || a.id - b.id);
  return columns;
}

/**
 * The same move the server makes (backend/app/services/deals.py): place a deal at an index in a column.
 * Across columns it takes the new stage's probability and, for Won and Lost, today's close date.
 * Positions in the columns it touches are renumbered 0..n-1.
 */
export function moveDeal(deals: Deal[], id: number, stage: Stage, index: number, today: string = todayIso()): Deal[] {
  const deal = deals.find((d) => d.id === id);
  if (!deal) return deals;
  const from = deal.stage;
  const columns = groupByStage(deals);
  columns[from] = columns[from].filter((d) => d.id !== id);
  const target = stage === from ? columns[from] : columns[stage];
  const at = Math.max(0, Math.min(index, target.length));
  let moved: Deal = deal;
  if (stage !== from) {
    const closeDate = stage === "Won" || stage === "Lost" ? today : deal.close_date;
    moved = {
      ...deal,
      stage,
      probability: PROBABILITY[stage],
      close_date: closeDate,
      late: isLate(stage, closeDate, today),
    };
  }
  const next = [...target.slice(0, at), moved, ...target.slice(at)];
  columns[stage] = next;
  const touched = new Set<Stage>([from, stage]);
  const result: Deal[] = [];
  for (const s of STAGES) {
    columns[s].forEach((d, position) => result.push(touched.has(s) ? { ...d, position } : d));
  }
  return result;
}

export interface Totals {
  value: number;
  expected: number;
  count: number;
}

export function totals(deals: Deal[]): Totals {
  return {
    value: deals.reduce((sum, d) => sum + d.value, 0),
    expected: Math.round(deals.reduce((sum, d) => sum + (d.value * d.probability) / 100, 0)),
    count: deals.length,
  };
}

/** The board header counts open deals only. */
export function openTotals(deals: Deal[]): Totals {
  return totals(deals.filter((d) => isOpen(d.stage)));
}
