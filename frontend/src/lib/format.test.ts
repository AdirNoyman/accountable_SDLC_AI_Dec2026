import { describe, expect, it } from "vitest";
import { dueLabel, formatDate, formatDateShort, formatDateTime, formatUsd, formatUsdShort, greeting, nowLocalIso, plural, shortNumber, todayIso } from "./format";

describe("money", () => {
  it("shows whole dollars with the currency", () => {
    expect(formatUsd(48000)).toBe("USD 48,000");
    expect(formatUsd(0)).toBe("USD 0");
    expect(formatUsd(1234567)).toBe("USD 1,234,567");
  });
  it("shortens for charts", () => {
    expect(formatUsdShort(48000)).toBe("USD 48K");
    expect(formatUsdShort(48500)).toBe("USD 48.5K");
    expect(formatUsdShort(950)).toBe("USD 950");
    expect(formatUsdShort(1_200_000)).toBe("USD 1.2M");
    expect(shortNumber(0)).toBe("0");
  });
});

describe("dates", () => {
  it("formats dates and times", () => {
    expect(formatDate("2026-06-15")).toBe("15 Jun 2026");
    expect(formatDateShort("2026-06-05")).toBe("5 Jun");
    expect(formatDateTime("2026-06-15T10:30:00")).toBe("15 Jun 2026, 10:30");
  });
  it("builds input values from a date", () => {
    const d = new Date(2026, 0, 5, 9, 7);
    expect(todayIso(d)).toBe("2026-01-05");
    expect(nowLocalIso(d)).toBe("2026-01-05T09:07");
  });
  it("words follow-up due dates", () => {
    expect(dueLabel(-3, "2026-06-12")).toBe("3 days late");
    expect(dueLabel(-1, "2026-06-14")).toBe("1 day late");
    expect(dueLabel(0, "2026-06-15")).toBe("Today");
    expect(dueLabel(1, "2026-06-16")).toBe("Tomorrow");
    expect(dueLabel(5, "2026-06-20")).toBe("20 Jun");
  });
  it("greets by time of day and pluralises", () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe("Good morning");
    expect(greeting(new Date(2026, 0, 1, 14))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 0, 1, 20))).toBe("Good evening");
    expect(plural(1, "deal")).toBe("1 deal");
    expect(plural(2, "activity", "activities")).toBe("2 activities");
  });
});
