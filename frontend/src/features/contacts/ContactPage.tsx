import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useActivities, useContact, useDealActivities } from "../../api/hooks";
import { ActivityTimeline } from "../../components/ActivityTimeline";
import { DeleteDialog } from "../../components/DeleteDialog";
import { Details } from "../../components/Details";
import { NotFound } from "../../components/NotFound";
import { LatePill, StagePill, StatusPill } from "../../components/Pill";
import { PanelSkeleton } from "../../components/Skeleton";
import { formatDate, formatUsd } from "../../lib/format";
import { mergeContactTimeline } from "../../lib/timeline";
import { DealForm } from "../deals/DealForm";
import { ContactForm } from "./ContactForm";

export function ContactPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data, isPending, isError } = useContact(id);
  const own = useActivities({ contact_id: id });
  const dealActivities = useDealActivities((data?.deals ?? []).map((d) => d.id));
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isError) return <NotFound what="This contact" back="/contacts" />;
  if (isPending) return <PanelSkeleton />;

  const entries = mergeContactTimeline(
    own.data ?? [],
    data.deals.map((deal, i) => ({ deal, activities: dealActivities[i]?.data ?? [] })),
  );

  return (
    <>
      <div className="page-head">
        <div>
          <p className="crumb">
            <Link to="/contacts">Contacts</Link>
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
        <div className="stack">
          <section className="panel" aria-label="Details">
            <Details
              items={[
                ["Status", <StatusPill key="s" status={data.status} />],
                [
                  "Organization",
                  <Link key="o" className="link" to={`/organizations/${data.organization_id}`}>
                    {data.organization_name}
                  </Link>,
                ],
                ["Job title", data.job_title],
                ["Email", data.email],
                ["Phone", data.phone],
              ]}
            />
          </section>
          <section className="panel" aria-label="Deals">
            <div className="panel-head">
              <h2>Deals with this contact</h2>
              <button type="button" className="btn small" onClick={() => setAdding(true)}>
                Add deal
              </button>
            </div>
            {data.deals.length === 0 ? (
              <p className="muted">This person is not the main contact on any deal.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Deal</th>
                    <th>Stage</th>
                    <th className="num">Value</th>
                    <th className="num">Close date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.deals.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <Link className="link" to={`/deals/${d.id}`}>
                          {d.name}
                        </Link>
                      </td>
                      <td>
                        <StagePill stage={d.stage} />
                      </td>
                      <td className="num mono">{formatUsd(d.value)}</td>
                      <td className="num mono">
                        {d.late && <LatePill />} {formatDate(d.close_date)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
        <ActivityTimeline parent={{ contact_id: id }} entries={entries} />
      </div>
      {editing && <ContactForm contact={data} onClose={() => setEditing(false)} />}
      {adding && <DealForm organizationId={data.organization_id} contactId={id} onClose={() => setAdding(false)} />}
      {deleting && <DeleteDialog kind="contacts" id={id} onClose={() => setDeleting(false)} onDeleted={() => navigate("/contacts")} />}
    </>
  );
}
