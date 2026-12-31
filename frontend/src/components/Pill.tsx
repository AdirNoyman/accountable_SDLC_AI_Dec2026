import type { ContactStatus, Stage } from "../api/types";
import { STAGE_COLOR, STAGE_INK, STATUS_COLOR, STATUS_INK, STATUS_LABEL } from "../lib/stages";

export function StagePill({ stage }: { stage: Stage }) {
  return (
    <span className="pill" style={{ background: STAGE_COLOR[stage], color: STAGE_INK[stage] }} data-stage={stage}>
      {stage}
    </span>
  );
}

export function StatusPill({ status }: { status: ContactStatus }) {
  return (
    <span className="pill" style={{ background: STATUS_COLOR[status], color: STATUS_INK[status] }} data-status={status}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function LatePill() {
  return <span className="pill late">Late</span>;
}
