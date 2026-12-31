import type { Stage } from "../api/types";
import { todayIso } from "./format";
import { isOpen } from "./stages";

/** R-8: an open deal whose close date is before today. The server's `late` flag wins after a refetch. */
export function isLate(stage: Stage, closeDate: string, today: string = todayIso()): boolean {
  return isOpen(stage) && closeDate < today;
}
