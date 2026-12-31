import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSaveOrganization } from "../../api/hooks";
import type { Organization } from "../../api/types";
import { Drawer } from "../../components/Drawer";
import { Field } from "../../components/Field";

export const organizationSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  website: z.string().trim(),
  industry: z.string().trim(),
  notes: z.string().trim(),
});
type Values = z.infer<typeof organizationSchema>;

export function OrganizationForm({ organization, onClose }: { organization?: Organization; onClose: () => void }) {
  const save = useSaveOrganization();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? "",
      website: organization?.website ?? "",
      industry: organization?.industry ?? "",
      notes: organization?.notes ?? "",
    },
  });

  return (
    <Drawer title={organization ? "Edit organization" : "Add organization"} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit((data) => save.mutate({ id: organization?.id, data }, { onSuccess: onClose }))}>
        <Field label="Name" htmlFor="org-name" error={errors.name?.message}>
          <input id="org-name" {...register("name")} aria-invalid={!!errors.name} />
        </Field>
        <Field label="Website" htmlFor="org-website">
          <input id="org-website" {...register("website")} />
        </Field>
        <Field label="Industry" htmlFor="org-industry">
          <input id="org-industry" {...register("industry")} />
        </Field>
        <Field label="Notes" htmlFor="org-notes">
          <textarea id="org-notes" {...register("notes")} />
        </Field>
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn" disabled={save.isPending}>
            Save
          </button>
        </div>
      </form>
    </Drawer>
  );
}
