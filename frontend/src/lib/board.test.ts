import { describe, expect, it } from "vitest";
import type { Deal, Stage } from "../api/types";
import { deal } from "../test/utils";
import { groupByStage, moveDeal, openTotals, totals } from "./board";

const TODAY = "2026-06-15";

/** Same cases as backend/tests/test_move.py, so client and server agree. */
function column(names: string[], stage: Stage = "New"): Deal[] {
  return names.map((name, i) => deal({ id: 100 + i + (stage === "New" ? 0 : 50), name, stage, position: i }));
}
const names = (deals: Deal[], stage: Stage) => groupByStage(deals)[stage].map((d) => d.name);
const positions = (deals: Deal[], stage: Stage) => groupByStage(deals)[stage].map((d) => d.position);
const byName = (deals: Deal[], name: string) => deals.find((d) => d.name === name)!;

describe("moveDeal within a column", () => {
  const cases: [string, number, string[]][] = [
    ["a", 2, ["b", "c", "a"]],
    ["c", 0, ["c", "a", "b"]],
    ["a", 1, ["b", "a", "c"]],
    ["c", 1, ["a", "c", "b"]],
    ["b", 1, ["a", "b", "c"]],
    ["a", 99, ["b", "c", "a"]],
  ];
  it.each(cases)("moves %s to index %i", (who, index, expected) => {
    const deals = column(["a", "b", "c"]);
    const next = moveDeal(deals, byName(deals, who).id, "New", index, TODAY);
    expect(names(next, "New")).toEqual(expected);
    expect(positions(next, "New")).toEqual([0, 1, 2]);
  });
  it("changes nothing else", () => {
    const deals = column(["a", "b"]);
    const next = moveDeal(deals, deals[0].id, "New", 1, TODAY);
    expect(byName(next, "a").probability).toBe(10);
    expect(byName(next, "a").close_date).toBe("2030-01-01");
  });
});

describe("moveDeal across columns", () => {
  it("renumbers both columns and takes the new stage's probability", () => {
    const deals = [...column(["a", "b", "c"]), ...column(["x", "y"], "Qualified")];
    const next = moveDeal(deals, byName(deals, "b").id, "Qualified", 1, TODAY);
    expect(names(next, "New")).toEqual(["a", "c"]);
    expect(names(next, "Qualified")).toEqual(["x", "b", "y"]);
    expect(positions(next, "New")).toEqual([0, 1]);
    expect(positions(next, "Qualified")).toEqual([0, 1, 2]);
    expect(byName(next, "b").probability).toBe(25);
    expect(byName(next, "b").stage).toBe("Qualified");
  });
  it("takes today's close date on Won and Lost, and clears the late flag", () => {
    const deals = [deal({ name: "late", late: true, close_date: "2026-01-01" })];
    const won = moveDeal(deals, deals[0].id, "Won", 0, TODAY)[0];
    expect(won).toMatchObject({ stage: "Won", probability: 100, close_date: TODAY, late: false });
    const lost = moveDeal(deals, deals[0].id, "Lost", 0, TODAY)[0];
    expect(lost).toMatchObject({ stage: "Lost", probability: 0, close_date: TODAY });
  });
  it("keeps a late flag when moving between open stages", () => {
    const deals = [deal({ name: "late", late: true, close_date: "2026-01-01" })];
    expect(moveDeal(deals, deals[0].id, "Proposal", 0, TODAY)[0].late).toBe(true);
  });
  it("handles first, last and empty targets", () => {
    const deals = [...column(["a", "b"]), ...column(["x", "y"], "Proposal")];
    let next = moveDeal(deals, byName(deals, "a").id, "Proposal", 0, TODAY);
    next = moveDeal(next, byName(next, "b").id, "Proposal", 99, TODAY);
    expect(names(next, "Proposal")).toEqual(["a", "x", "y", "b"]);
    expect(names(next, "New")).toEqual([]);
    next = moveDeal(next, byName(next, "a").id, "Negotiation", 0, TODAY);
    expect(names(next, "Negotiation")).toEqual(["a"]);
  });
  it("ignores an unknown deal and does not mutate its input", () => {
    const deals = column(["a", "b"]);
    const copy = JSON.stringify(deals);
    expect(moveDeal(deals, 99999, "Won", 0, TODAY)).toBe(deals);
    moveDeal(deals, deals[0].id, "Won", 0, TODAY);
    expect(JSON.stringify(deals)).toBe(copy);
  });
  it("keeps positions contiguous over many moves", () => {
    let deals = column(["a", "b", "c", "d", "e"]);
    const stages: Stage[] = ["New", "Qualified", "Proposal", "New", "Negotiation", "Qualified"];
    for (let i = 0; i < 30; i++) deals = moveDeal(deals, deals[i % 5].id, stages[i % 6], (i * 7) % 4, TODAY);
    for (const s of ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] as Stage[]) {
      const p = positions(deals, s);
      expect(p).toEqual(p.map((_, i) => i));
    }
  });
});

describe("board totals", () => {
  const deals = [
    deal({ stage: "New", value: 1000, probability: 10 }),
    deal({ stage: "Proposal", value: 4000, probability: 50 }),
    deal({ stage: "Won", value: 9000, probability: 100 }),
    deal({ stage: "Lost", value: 7000, probability: 0 }),
  ];
  it("sums value and expected revenue for a column", () => {
    expect(totals([deals[1]])).toEqual({ value: 4000, expected: 2000, count: 1 });
    expect(totals([])).toEqual({ value: 0, expected: 0, count: 0 });
  });
  it("counts open deals only in the board header", () => {
    expect(openTotals(deals)).toEqual({ value: 5000, expected: 2100, count: 2 });
  });
  it("changes at once when a card moves to Won", () => {
    const next = moveDeal(deals, deals[1].id, "Won", 0, TODAY);
    expect(openTotals(next)).toEqual({ value: 1000, expected: 100, count: 1 });
    expect(totals(groupByStage(next).Won)).toEqual({ value: 13000, expected: 13000, count: 2 });
  });
});
