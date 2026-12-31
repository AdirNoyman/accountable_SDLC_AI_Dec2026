import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STAGES, CONTACT_STATUSES } from "../api/types";
import { STAGE_COLOR, STAGE_INK } from "../lib/stages";
import { StagePill, StatusPill } from "./Pill";

describe("pills", () => {
  it.each(STAGES)("stage %s uses its color tokens", (stage) => {
    render(<StagePill stage={stage} />);
    const pill = screen.getByText(stage);
    expect(pill.style.background).toBe(STAGE_COLOR[stage]);
    expect(pill.style.color).toBe(STAGE_INK[stage]);
  });
  it("maps the stages to the chosen brand colors (concern 8)", () => {
    expect(STAGE_COLOR).toEqual({
      New: "var(--stage-new)",
      Qualified: "var(--stage-qualified)",
      Proposal: "var(--stage-proposal)",
      Negotiation: "var(--stage-negotiation)",
      Won: "var(--stage-won)",
      Lost: "var(--stage-lost)",
    });
  });
  it.each(CONTACT_STATUSES)("status %s renders with a status token", (status) => {
    render(<StatusPill status={status} />);
    expect(document.querySelector(`[data-status="${status}"]`)!.getAttribute("style")).toContain(`--status-${status}`);
  });
});
