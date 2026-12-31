import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Dashboard } from "../../api/types";
import { Funnel } from "./Charts";
import { funnelBars, overdueLine, wonSummary } from "./figures";

const funnel: Dashboard["funnel"] = [
  { stage: "New", value: 100000, count: 10 },
  { stage: "Qualified", value: 80000, count: 8 },
  { stage: "Proposal", value: 60000, count: 6 },
  { stage: "Negotiation", value: 48000, count: 4 },
  { stage: "Won", value: 24000, count: 1 },
];

describe("funnel", () => {
  it("scales each bar against the first and only shrinks", () => {
    const bars = funnelBars(funnel);
    expect(bars.map((b) => b.width)).toEqual([100, 80, 60, 48, 24]);
    const values = bars.map((b) => b.value);
    expect(values).toEqual([...values].sort((a, b) => b - a));
  });
  it("labels bars like USD 48K with the deal count", () => {
    expect(funnelBars(funnel).map((b) => b.label)).toEqual([
      "USD 100K · 10 deals",
      "USD 80K · 8 deals",
      "USD 60K · 6 deals",
      "USD 48K · 4 deals",
      "USD 24K · 1 deal",
    ]);
  });
  it("renders every stage with its label", () => {
    render(<Funnel funnel={funnel} />);
    const list = screen.getByRole("list", { name: "Sales funnel" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    expect(within(list).getByText("USD 48K · 4 deals")).toBeInTheDocument();
  });
  it("handles an empty funnel", () => {
    expect(funnelBars([{ stage: "New", value: 0, count: 0 }])[0].width).toBe(0);
    expect(wonSummary([{ stage: "New", value: 0, count: 0 }])).toBe("");
    expect(wonSummary(funnel)).toBe("1 of 10 deals reached Won.");
  });
});

describe("greeting line", () => {
  it("states the overdue count in plain words", () => {
    expect(overdueLine(0)).toBe("Nothing is overdue. Here is what comes next.");
    expect(overdueLine(1)).toBe("One follow-up is overdue. Here is what needs you first.");
    expect(overdueLine(2)).toBe("Two follow-ups are overdue. Here is what needs you first.");
    expect(overdueLine(12)).toBe("12 follow-ups are overdue. Here is what needs you first.");
  });
});
