import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useActivities, useDeal } from "../../api/hooks";
import { ActivityTimeline } from "../../components/ActivityTimeline";
import { DeleteDialog } from "../../components/DeleteDialog";
import { Details } from "../../components/Details";
import { NotFound } from "../../components/NotFound";
import { LatePill, StagePill } from "../../components/Pill";
import { PanelSkeleton } from "../../components/Skeleton";
import { formatDate, formatUsd } from "../../lib/format";
import { sortTimeline } from "../../lib/timeline";
import { DealForm } from "./DealForm";

export function DealPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data, isPending, isError } = useDeal(id);
  const activities = useActivities({ deal_id: id });
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isError) return <NotFound what="This deal" back="/deals" />;
  if (isPending) return <PanelSkeleton />;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="crumb">
            <Link to="/deals">Deals</Link>
          </p>
          <h1>{data.name}</h1>
        </div>
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button type="button" className="btn danger" onClick={() => setDeleting(true)}>
            Delete
          </button>
        </div>
      </div>
      <div className="record-grid">
        <section className="panel" aria-label="Details">
          <Details
            items={[
              ["Stage", <StagePill key="s" stage={data.stage} />],
              ["Value", <span key="v" className="mono">{formatUsd(data.value)}</span>],
              ["Probability", <span key="p" className="mono">{data.probability}%</span>],
              [
                "Close date",
                <span key="c" className="mono" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                  {data.late && <LatePill />}
                  {formatDate(data.close_date)}
                </span>,
              ],
              [
                "Organization",
                <Link key="o" className="link" to={`/organizations/${data.organization_id}`}>
                  {data.organization_name}
                </Link>,
              ],
              [
                "Main contact",
                data.contact_id ? (
                  <Link key="m" className="link" to={`/contacts/${data.contact_id}`}>
                    {data.contact_name}
                  </Link>
                ) : null,
              ],
            ]}
          />
        </section>
        <ActivityTimeline parent={{ deal_id: id }} entries={sortTimeline(activities.data ?? [])} />
      </div>
      {editing && <DealForm deal={data} onClose={() => setEditing(false)} />}
      {deleting && <DeleteDialog kind="deals" id={id} onClose={() => setDeleting(false)} onDeleted={() => navigate("/deals")} />}
    </>
  );
}
