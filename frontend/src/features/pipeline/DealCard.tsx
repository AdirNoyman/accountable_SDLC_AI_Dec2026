import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "react-router-dom";
import type { Deal } from "../../api/types";
import { LatePill } from "../../components/Pill";
import { formatDateShort, formatUsd, formatUsdShort } from "../../lib/format";
import { isOpen } from "../../lib/stages";

export function CardBody({ deal }: { deal: Deal }) {
  if (!isOpen(deal.stage)) {
    return (
      <>
        <div className="name">
          <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
        </div>
        <div className="foot">
          <span className="mono" style={{ fontWeight: 600 }}>
            {formatUsdShort(deal.value)}
          </span>
          <span className="mono muted">{formatDateShort(deal.close_date)}</span>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="name">
        <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
      </div>
      <div className="org">{deal.organization_name}</div>
      <div className="foot">
        <span className="mono" style={{ fontWeight: 600 }}>
          {formatUsd(deal.value)}
        </span>
        {deal.late ? <LatePill /> : <span className="mono muted">{formatDateShort(deal.close_date)}</span>}
      </div>
    </>
  );
}

export function DealCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  return (
    <div
      ref={setNodeRef}
      className={`card ${isOpen(deal.stage) ? "" : "mini"} ${isDragging ? "slot" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-testid="deal-card"
      data-deal={deal.name}
      {...attributes}
      {...listeners}
    >
      <CardBody deal={deal} />
    </div>
  );
}

export function CardOverlay({ deal }: { deal: Deal }) {
  return (
    <div className={`card overlay ${isOpen(deal.stage) ? "" : "mini"}`}>
      <CardBody deal={deal} />
    </div>
  );
}
