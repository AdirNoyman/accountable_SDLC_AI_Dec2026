const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Whole US dollars with the currency: USD 48,000 */
export function formatUsd(value: number): string {
  return `USD ${Math.round(value).toLocaleString("en-US")}`;
}

/** Short form for charts and tight spaces: USD 48K, USD 1.2M */
export function formatUsdShort(value: number): string {
  return `USD ${shortNumber(value)}`;
}

/** The number part of formatUsdShort, for axis ticks. */
export function shortNumber(value: number): string {
  const abs = Math.abs(value);
  const trim = (n: number) => String(Math.round(n * 10) / 10);
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 1_000) return `${trim(value / 1_000)}K`;
  return String(Math.round(value));
}

function parts(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

/** 2026-06-15 becomes 15 Jun 2026 */
export function formatDate(iso: string): string {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** 2026-06-15 becomes 15 Jun */
export function formatDateShort(iso: string): string {
  const { m, d } = parts(iso);
  return `${d} ${MONTHS[m - 1]}`;
}

/** 2026-06-15T10:30:00 becomes 15 Jun 2026, 10:30 */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${iso.slice(11, 16)}`;
}

/** Value for an input of type date */
export function todayIso(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Value for an input of type datetime-local */
export function nowLocalIso(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${todayIso(now)}T${p(now.getHours())}:${p(now.getMinutes())}`;
}

export function plural(n: number, word: string, many?: string): string {
  return `${n} ${n === 1 ? word : (many ?? word + "s")}`;
}

/** Follow-up due wording: 3 days late, Today, Tomorrow, or the date. */
export function dueLabel(daysFromToday: number, iso: string): string {
  if (daysFromToday < 0) return `${plural(-daysFromToday, "day")} late`;
  if (daysFromToday === 0) return "Today";
  if (daysFromToday === 1) return "Tomorrow";
  return formatDateShort(iso);
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
