import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { CardBody } from "../features/pipeline/DealCard";
import { deal } from "../test/utils";
import { isLate } from "./late";

describe("late check", () => {
  it("is late only for open deals with a close date before today", () => {
    expect(isLate("New", "2026-06-14", "2026-06-15")).toBe(true);
    expect(isLate("Negotiation", "2026-06-14", "2026-06-15")).toBe(true);
    expect(isLate("New", "2026-06-15", "2026-06-15")).toBe(false);
    expect(isLate("Proposal", "2026-07-01", "2026-06-15")).toBe(false);
    expect(isLate("Won", "2026-01-01", "2026-06-15")).toBe(false);
    expect(isLate("Lost", "2026-01-01", "2026-06-15")).toBe(false);
  });
});

describe("Late badge", () => {
  const show = (d = deal()) => render(<MemoryRouter><CardBody deal={d} /></MemoryRouter>);
  it("shows on a late open card", () => {
    show(deal({ late: true, close_date: "2020-01-01" }));
    expect(screen.getByText("Late")).toBeInTheDocument();
  });
  it("is absent on an on-time card, which shows its date", () => {
    show(deal({ close_date: "2030-01-05" }));
    expect(screen.queryByText("Late")).toBeNull();
    expect(screen.getByText("5 Jan")).toBeInTheDocument();
  });
  it("is absent on closed deals", () => {
    show(deal({ stage: "Won", close_date: "2020-01-01" }));
    expect(screen.queryByText("Late")).toBeNull();
  });
});
