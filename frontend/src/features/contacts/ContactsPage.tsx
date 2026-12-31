import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useContacts } from "../../api/hooks";
import { CONTACT_STATUSES, type Contact, type ContactStatus } from "../../api/types";
import { DataTable } from "../../components/DataTable";
import { DeleteDialog } from "../../components/DeleteDialog";
import { StatusPill } from "../../components/Pill";
import { PanelSkeleton } from "../../components/Skeleton";
import { STATUS_LABEL } from "../../lib/stages";
import { ContactForm } from "./ContactForm";

export const contactColumns: ColumnDef<Contact, any>[] = [
  {
    id: "name",
    header: "Name",
    accessorFn: (c) => c.name,
    cell: ({ row }) => (
      <Link className="link" to={`/contacts/${row.original.id}`}>
        {row.original.name}
      </Link>
    ),
  },
  {
    id: "organization",
    header: "Organization",
    accessorFn: (c) => c.organization_name,
    cell: ({ row }) => <Link to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</Link>,
  },
  { id: "job_title", header: "Job title", accessorFn: (c) => c.job_title },
  { id: "email", header: "Email", accessorFn: (c) => c.email },
  { id: "phone", header: "Phone", accessorFn: (c) => c.phone },
  {
    id: "status",
    header: "Status",
    accessorFn: (c) => c.status,
    cell: ({ row }) => <StatusPill status={row.original.status} />,
    meta: { searchText: (c: Contact) => STATUS_LABEL[c.status] },
  },
];

export function ContactStatusFilter({ value, onChange }: { value: ContactStatus | "all"; onChange: (v: ContactStatus | "all") => void }) {
  const options: (ContactStatus | "all")[] = ["all", ...CONTACT_STATUSES];
  return (
    <div className="segmented" role="group" aria-label="Filter by status">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}>
          {o === "all" ? "All" : STATUS_LABEL[o]}
        </button>
      ))}
    </div>
  );
}

export function filterByStatus(contacts: Contact[], status: ContactStatus | "all"): Contact[] {
  return status === "all" ? contacts : contacts.filter((c) => c.status === status);
}

export function ContactsPage() {
  const { data } = useContacts();
  const [status, setStatus] = useState<ContactStatus | "all">("all");
  const [form, setForm] = useState<{ contact?: Contact } | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Contacts</h1>
          <p className="sub">The people we deal with, from leads to customers</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setForm({})}>
            Add contact
          </button>
        </div>
      </div>
      {!data ? (
        <PanelSkeleton />
      ) : (
        <DataTable
          data={filterByStatus(data, status)}
          columns={contactColumns}
          noun="contact"
          emptyText={status === "all" ? "No contacts yet. Add the first one." : `No ${STATUS_LABEL[status].toLowerCase()} contacts.`}
          addLabel="Add contact"
          onAdd={() => setForm({})}
          onEdit={(contact) => setForm({ contact })}
          onDelete={setDeleting}
          toolbar={<ContactStatusFilter value={status} onChange={setStatus} />}
          rowLabel={(c) => c.name}
        />
      )}
      {form && <ContactForm contact={form.contact} onClose={() => setForm(null)} />}
      {deleting && <DeleteDialog kind="contacts" id={deleting.id} onClose={() => setDeleting(null)} onDeleted={() => setDeleting(null)} />}
    </>
  );
}
