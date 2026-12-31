import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useOrganization } from "../../api/hooks";
import type { Contact, Deal } from "../../api/types";
import { DataTable } from "../../components/DataTable";
import { DeleteDialog, type DeleteKind } from "../../components/DeleteDialog";
import { Details } from "../../components/Details";
import { NotFound } from "../../components/NotFound";
import { PanelSkeleton } from "../../components/Skeleton";
import { ContactForm } from "../contacts/ContactForm";
import { contactColumns } from "../contacts/ContactsPage";
import { DealForm } from "../deals/DealForm";
import { dealColumns } from "../deals/DealsPage";
import { OrganizationForm } from "./OrganizationForm";

export function OrganizationPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data, isPending, isError } = useOrganization(id);
  const [editing, setEditing] = useState(false);
  const [contactForm, setContactForm] = useState<{ contact?: Contact } | null>(null);
  const [dealForm, setDealForm] = useState<{ deal?: Deal } | null>(null);
  const [deleting, setDeleting] = useState<{ kind: DeleteKind; id: number; local: boolean } | null>(null);

  if (isError) return <NotFound what="This organization" back="/organizations" />;
  if (isPending) return <PanelSkeleton />;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="crumb">
            <Link to="/organizations">Organizations</Link>
          </p>
          <h1>{data.name}</h1>
        </div>
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button type="button" className="btn danger" onClick={() => setDeleting({ kind: "organizations", id, local: true })}>
            Delete
          </button>
        </div>
      </div>
      <div className="stack">
        <section className="panel" aria-label="Details">
          <Details
            items={[
              ["Industry", data.industry],
              ["Website", data.website],
              ["Contacts", String(data.contact_count)],
              ["Open deals", String(data.open_deal_count)],
              ["Notes", data.notes],
            ]}
          />
        </section>
        <section aria-label="Contacts">
          <div className="panel-head">
            <h2>Contacts</h2>
            <button type="button" className="btn small" onClick={() => setContactForm({})}>
              Add contact
            </button>
          </div>
          <DataTable
            data={data.contacts}
            columns={contactColumns.filter((c) => c.id !== "organization")}
            noun="contact"
            emptyText="No contacts at this organization yet. Add the first one."
            addLabel="Add contact"
            onAdd={() => setContactForm({})}
            onEdit={(contact) => setContactForm({ contact })}
            onDelete={(c) => setDeleting({ kind: "contacts", id: c.id, local: false })}
            rowLabel={(c) => c.name}
          />
        </section>
        <section aria-label="Deals">
          <div className="panel-head">
            <h2>Deals</h2>
            <button type="button" className="btn small" onClick={() => setDealForm({})}>
              Add deal
            </button>
          </div>
          <DataTable
            data={data.deals}
            columns={dealColumns.filter((c) => c.id !== "organization")}
            noun="deal"
            emptyText="No deals with this organization yet. Add the first one."
            addLabel="Add deal"
            onAdd={() => setDealForm({})}
            onEdit={(deal) => setDealForm({ deal })}
            onDelete={(d) => setDeleting({ kind: "deals", id: d.id, local: false })}
            rowLabel={(d) => d.name}
          />
        </section>
      </div>
      {editing && <OrganizationForm organization={data} onClose={() => setEditing(false)} />}
      {contactForm && <ContactForm contact={contactForm.contact} organizationId={id} onClose={() => setContactForm(null)} />}
      {dealForm && <DealForm deal={dealForm.deal} organizationId={id} onClose={() => setDealForm(null)} />}
      {deleting && (
        <DeleteDialog
          kind={deleting.kind}
          id={deleting.id}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            const local = deleting.local;
            setDeleting(null);
            if (local) navigate("/organizations");
          }}
        />
      )}
    </>
  );
}
