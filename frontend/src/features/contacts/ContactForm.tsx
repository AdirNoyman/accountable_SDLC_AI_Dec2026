import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useOrganizations, useSaveContact } from "../../api/hooks";
import { CONTACT_STATUSES, type Contact } from "../../api/types";
import { Drawer } from "../../components/Drawer";
import { Field } from "../../components/Field";
import { STATUS_LABEL } from "../../lib/stages";

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().refine((v) => v === "" || /^\S+@\S+\.\S+$/.test(v), "Enter a valid email address."),
  phone: z.string().trim(),
  job_title: z.string().trim(),
  organization_id: z.number({ error: "Choose an organization." }).int().positive("Choose an organization."),
  status: z.enum(CONTACT_STATUSES),
});
type Values = z.infer<typeof contactSchema>;

export function ContactForm({ contact, organizationId, onClose }: { contact?: Contact; organizationId?: number; onClose: () => void }) {
  const save = useSaveContact();
  const orgs = useOrganizations();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      job_title: contact?.job_title ?? "",
      organization_id: (contact?.organization_id ?? organizationId) as number,
      status: contact?.status ?? "lead",
    },
  });

  return (
    <Drawer title={contact ? "Edit contact" : "Add contact"} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit((data) => save.mutate({ id: contact?.id, data }, { onSuccess: onClose }))}>
        <Field label="Name" htmlFor="c-name" error={errors.name?.message}>
          <input id="c-name" {...register("name")} aria-invalid={!!errors.name} />
        </Field>
        <Field label="Organization" htmlFor="c-org" error={errors.organization_id?.message}>
          <select id="c-org" {...register("organization_id", { setValueAs: (v) => (v === "" ? undefined : Number(v)) })} aria-invalid={!!errors.organization_id}>
            <option value="">Choose an organization</option>
            {orgs.data?.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="row-2">
          <Field label="Job title" htmlFor="c-title">
            <input id="c-title" {...register("job_title")} />
          </Field>
          <Field label="Status" htmlFor="c-status">
            <select id="c-status" {...register("status")}>
              {CONTACT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Email" htmlFor="c-email" error={errors.email?.message}>
          <input id="c-email" type="email" {...register("email")} aria-invalid={!!errors.email} />
        </Field>
        <Field label="Phone" htmlFor="c-phone">
          <input id="c-phone" {...register("phone")} />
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
