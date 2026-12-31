import { Link } from "react-router-dom";
import type { FollowUp } from "../../api/types";
import { dueLabel } from "../../lib/format";

export function FollowUpCard({ item, onDone, busy }: { item: FollowUp; onDone: (id: number) => void; busy?: boolean }) {
  return (
    <article className={`task ${item.overdue ? "overdue" : ""}`} data-testid="follow-up" data-overdue={item.overdue}>
      <div className="when mono">{dueLabel(item.days_from_today, item.follow_up_date!)}</div>
      <div>
        <div className="text">{item.description}</div>
        <Link className="parent" to={`/${item.parent_type === "deal" ? "deals" : "contacts"}/${item.parent_id}`}>
          {item.parent_name}
        </Link>
      </div>
      <button type="button" className="text-btn" disabled={busy} onClick={() => onDone(item.id)} aria-label={`Mark done: ${item.description}`}>
        Mark done
      </button>
    </article>
  );
}
