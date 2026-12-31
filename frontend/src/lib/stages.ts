import type { ContactStatus, Stage } from "../api/types";

export const OPEN_STAGES: Stage[] = ["New", "Qualified", "Proposal", "Negotiation"];

export const PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage);

/** Colors are CSS variables from theme.css, so no hex value lives in code. */
export const STAGE_COLOR: Record<Stage, string> = {
  New: "var(--stage-new)",
  Qualified: "var(--stage-qualified)",
  Proposal: "var(--stage-proposal)",
  Negotiation: "var(--stage-negotiation)",
  Won: "var(--stage-won)",
  Lost: "var(--stage-lost)",
};
export const STAGE_INK: Record<Stage, string> = {
  New: "var(--on-stage-new)",
  Qualified: "var(--on-stage-qualified)",
  Proposal: "var(--on-stage-proposal)",
  Negotiation: "var(--on-stage-negotiation)",
  Won: "var(--on-stage-won)",
  Lost: "var(--on-stage-lost)",
};

export const STATUS_COLOR: Record<ContactStatus, string> = {
  lead: "var(--status-lead)",
  qualified: "var(--status-qualified)",
  customer: "var(--status-customer)",
};
export const STATUS_INK: Record<ContactStatus, string> = {
  lead: "var(--on-status-lead)",
  qualified: "var(--on-status-qualified)",
  customer: "var(--on-status-customer)",
};
export const STATUS_LABEL: Record<ContactStatus, string> = {
  lead: "Lead",
  qualified: "Qualified",
  customer: "Customer",
};
