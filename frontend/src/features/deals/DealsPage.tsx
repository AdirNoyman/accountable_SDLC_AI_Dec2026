import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useDeals } from "../../api/hooks";
import type { Deal } from "../../api/types";
import { DataTable } from "../../components/DataTable";
import { DeleteDialog } from "../../components/DeleteDialog";
import { LatePill, StagePill } from "../../components/Pill";
import { PanelSkeleton } from "../../components/Skeleton";
import { formatDate, formatUsd } from "../../lib/format";
import { DealForm } from "./DealForm";

export const dealColumns: ColumnDef<Deal, any>[] = [
  {
    id: "name",
    header: "Name",
    accessorFn: (d) => d.name,
    cell: ({ row }) => (
      <Link className="link" to={`/deals/${row.original.id}`}>
        {row.original.name}
      </Link>
    ),
  },
  {
    id: "organization",
    header: "Organization",
    accessorFn: (d) => d.organization_name,
    cell: ({ row }) => <Link to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</Link>,
  },
  {
    id: "contact",
    header: "Contact",
    accessorFn: (d) => d.contact_name ?? "",
    cell: ({ row }) =>
      row.original.contact_id ? <Link to={`/contacts/${row.original.contact_id}`}>{row.original.contact_name}</Link> : <span className="muted">None</span>,
  },
  { id: "stage", header: "Stage", accessorFn: (d) => d.stage, cell: ({ row }) => <StagePill stage={row.original.stage} /> },
  {
    id: "value",
    header: "Value",
    accessorFn: (d) => d.value,
    cell: ({ row }) => formatUsd(row.original.value),
    meta: { numeric: true, searchText: (d: Deal) => formatUsd(d.value) },
  },
  { id: "probability", header: "Probability", accessorFn: (d) => d.probability, cell: ({ row }) => `${row.original.probability}%`, meta: { numeric: true } },
  {
    id: "close_date",
    header: "Close date",
    accessorFn: (d) => d.close_date,
    cell: ({ row }) => (
      <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
        {row.original.late && <LatePill />}
        {formatDate(row.original.close_date)}
      </span>
    ),
    meta: { numeric: true, searchText: (d: Deal) => `${formatDate(d.close_date)} ${d.late ? "late" : ""}` },
  },
];

export function DealsPage() {
  const { data } = useDeals();
  const [form, setForm] = useState<{ deal?: Deal } | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Deals</h1>
          <p className="sub">Potential sales, with their stage, value and close date</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setForm({})}>
            Add deal
          </button>
        </div>
      </div>
      {!data ? (
        <PanelSkeleton />
      ) : (
        <DataTable
          data={data}
          columns={dealColumns}
          noun="deal"
          emptyText="No deals yet. Add the first one."
          addLabel="Add deal"
          onAdd={() => setForm({})}
          onEdit={(deal) => setForm({ deal })}
          onDelete={setDeleting}
          rowLabel={(d) => d.name}
        />
      )}
      {form && <DealForm deal={form.deal} onClose={() => setForm(null)} />}
      {deleting && <DeleteDialog kind="deals" id={deleting.id} onClose={() => setDeleting(null)} onDeleted={() => setDeleting(null)} />}
    </>
  );
}
