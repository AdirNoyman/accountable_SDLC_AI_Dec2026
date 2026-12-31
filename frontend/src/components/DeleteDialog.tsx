import { useDelete, useImpact } from "../api/hooks";
import type { ContactImpact, DealImpact, OrganizationImpact } from "../api/types";
import { describeContactDelete, describeDealDelete, describeOrganizationDelete } from "../lib/impact";
import { ConfirmDialog } from "./ConfirmDialog";

export type DeleteKind = "organizations" | "contacts" | "deals";

interface Props {
  kind: DeleteKind;
  id: number;
  onClose: () => void;
  onDeleted: () => void;
}

function describe(kind: DeleteKind, impact: OrganizationImpact | ContactImpact | DealImpact): string {
  if (kind === "organizations") return describeOrganizationDelete(impact as OrganizationImpact);
  if (kind === "contacts") return describeContactDelete(impact as ContactImpact);
  return describeDealDelete(impact as DealImpact);
}

/** R-9: every delete asks first and says what else goes with the record. */
export function DeleteDialog({ kind, id, onClose, onDeleted }: Props) {
  const impact = useImpact(kind, id);
  const remove = useDelete();

  if (impact.isError) {
    return <ConfirmDialog title="Cannot delete" message={impact.error.message} confirmLabel="Close" onConfirm={onClose} onCancel={onClose} />;
  }
  return (
    <ConfirmDialog
      title={impact.data ? `Delete ${impact.data.name}?` : "Delete record?"}
      message={impact.data ? describe(kind, impact.data) : "Checking what is linked to it."}
      busy={!impact.data || remove.isPending}
      onCancel={onClose}
      onConfirm={() => remove.mutate({ kind, id }, { onSuccess: onDeleted })}
    />
  );
}
