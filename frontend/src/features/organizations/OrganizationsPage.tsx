import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useOrganizations } from "../../api/hooks";
import type { Organization } from "../../api/types";
import { DataTable } from "../../components/DataTable";
import { DeleteDialog } from "../../components/DeleteDialog";
import { PanelSkeleton } from "../../components/Skeleton";
import { OrganizationForm } from "./OrganizationForm";

export const organizationColumns: ColumnDef<Organization, any>[] = [
  {
    id: "name",
    header: "Name",
    accessorFn: (o) => o.name,
    cell: ({ row }) => (
      <Link className="link" to={`/organizations/${row.original.id}`}>
        {row.original.name}
      </Link>
    ),
  },
  { id: "industry", header: "Industry", accessorFn: (o) => o.industry },
  { id: "website", header: "Website", accessorFn: (o) => o.website },
  { id: "contacts", header: "Contacts", accessorFn: (o) => o.contact_count, meta: { numeric: true } },
  { id: "open_deals", header: "Open deals", accessorFn: (o) => o.open_deal_count, meta: { numeric: true } },
];

export function OrganizationsPage() {
  const { data } = useOrganizations();
  const [form, setForm] = useState<{ organization?: Organization } | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Organizations</h1>
          <p className="sub">The companies we do business with</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setForm({})}>
            Add organization
          </button>
        </div>
      </div>
      {!data ? (
        <PanelSkeleton />
      ) : (
        <DataTable
          data={data}
          columns={organizationColumns}
          noun="organization"
          emptyText="No organizations yet. Add the first one."
          addLabel="Add organization"
          onAdd={() => setForm({})}
          onEdit={(organization) => setForm({ organization })}
          onDelete={setDeleting}
          rowLabel={(o) => o.name}
        />
      )}
      {form && <OrganizationForm organization={form.organization} onClose={() => setForm(null)} />}
      {deleting && <DeleteDialog kind="organizations" id={deleting.id} onClose={() => setDeleting(null)} onDeleted={() => setDeleting(null)} />}
    </>
  );
}
