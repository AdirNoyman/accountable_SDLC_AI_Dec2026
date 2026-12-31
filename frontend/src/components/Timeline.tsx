import { Link } from "react-router-dom";
import type { Activity } from "../api/types";
import { dueLabel, formatDateTime } from "../lib/format";
import type { TimelineEntry } from "../lib/timeline";
import { EditIcon, TrashIcon } from "./Icons";

const TYPE_LABEL: Record<Activity["type"], string> = { note: "Note", call: "Call", email: "Email", stage_change: "Stage change" };

interface Props {
  entries: TimelineEntry[];
  today: string;
  onEdit: (a: Activity) => void;
  onDelete: (a: Activity) => void;
  onMarkDone: (a: Activity) => void;
}

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);
}

/** Newest first. Stage changes cannot be edited, and entries borrowed from a deal are read-only. */
export function Timeline({ entries, today, onEdit, onDelete, onMarkDone }: Props) {
  if (entries.length === 0) return <p className="muted">Nothing logged yet. Log a note, call or email.</p>;
  return (
    <ol className="timeline">
      {entries.map((a) => {
        const readOnly = !!a.viaDeal;
        const days = a.follow_up_date ? daysBetween(today, a.follow_up_date) : 0;
        return (
          <li key={a.id} data-type={a.type}>
            <i className="dot" style={{ background: `var(--type-${a.type})` }} />
            <div>
              <div>
                <strong>{TYPE_LABEL[a.type]}</strong>: {a.description}
              </div>
              <div className="meta">
                <span className="mono">{formatDateTime(a.occurred_at)}</span>
                {a.viaDeal && (
                  <span className="tag">
                    Deal: <Link to={`/deals/${a.viaDeal.id}`}>{a.viaDeal.name}</Link>
                  </span>
                )}
                {a.follow_up_date && (
                  <span className={`followup ${a.follow_up_done ? "done" : a.overdue ? "overdue" : ""}`}>
                    Follow-up {a.follow_up_done ? "done" : dueLabel(days, a.follow_up_date).toLowerCase()}
                  </span>
                )}
                {a.follow_up_date && !a.follow_up_done && !readOnly && (
                  <button type="button" className="text-btn" onClick={() => onMarkDone(a)}>
                    Mark done
                  </button>
                )}
              </div>
            </div>
            <div className="row-actions">
              {!readOnly && a.type !== "stage_change" && (
                <button type="button" className="icon-btn" onClick={() => onEdit(a)} aria-label={`Edit ${TYPE_LABEL[a.type].toLowerCase()}`}>
                  <EditIcon />
                </button>
              )}
              {!readOnly && (
                <button type="button" className="icon-btn danger" onClick={() => onDelete(a)} aria-label={`Delete ${TYPE_LABEL[a.type].toLowerCase()}`}>
                  <TrashIcon />
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
