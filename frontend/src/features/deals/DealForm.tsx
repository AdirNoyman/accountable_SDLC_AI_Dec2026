import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useContacts, useOrganizations, useSaveDeal } from "../../api/hooks";
import { STAGES, type Contact, type Deal, type Stage } from "../../api/types";
import { Drawer } from "../../components/Drawer";
import { Field } from "../../components/Field";
import { todayIso } from "../../lib/format";
import { PROBABILITY } from "../../lib/stages";

export const dealSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  organization_id: z.number({ error: "Choose an organization." }).int().positive("Choose an organization."),
  contact_id: z.number().nullable(),
  stage: z.enum(STAGES),
  value: z.number({ error: "Enter the value as a whole number." }).int("Enter the value as a whole number.").min(0, "Value must be 0 or more."),
  probability: z
    .number({ error: "Enter a probability from 0 to 100." })
    .int("Enter a probability from 0 to 100.")
    .min(0, "Probability must be 0 or more.")
    .max(100, "Probability must be 100 or less."),
  close_date: z.string().min(1, "Close date is required."),
});
export type DealValues = z.infer<typeof dealSchema>;

/** R-3, concern 6: only the chosen organization's contacts can be the main contact. */
export function contactsOfOrganization(contacts: Contact[], organizationId: number | undefined): Contact[] {
  return organizationId ? contacts.filter((c) => c.organization_id === organizationId) : [];
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return todayIso(d);
}

interface Props {
  deal?: Deal;
  stage?: Stage;
  organizationId?: number;
  contactId?: number;
  onClose: () => void;
}

export function DealForm({ deal, stage, organizationId, contactId, onClose }: Props) {
  const save = useSaveDeal();
  const orgs = useOrganizations();
  const contacts = useContacts();
  const startStage = deal?.stage ?? stage ?? "New";
  const {
    register,
    handleSubmit,
    setValue,
    control,
    getValues,
    formState: { errors },
  } = useForm<DealValues>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      name: deal?.name ?? "",
      organization_id: (deal?.organization_id ?? organizationId) as number,
      contact_id: deal ? deal.contact_id : (contactId ?? null),
      stage: startStage,
      value: deal?.value ?? (undefined as unknown as number),
      probability: deal?.probability ?? PROBABILITY[startStage],
      close_date: deal?.close_date ?? addDays(todayIso(), 30),
    },
  });

  const orgId = useWatch({ control, name: "organization_id" });
  const available = contactsOfOrganization(contacts.data ?? [], orgId);

  // A contact from another organization cannot stay selected.
  useEffect(() => {
    const current = getValues("contact_id");
    if (current !== null && contacts.data && !available.some((c) => c.id === current)) setValue("contact_id", null);
  }, [orgId, contacts.data]); // eslint-disable-line react-hooks/exhaustive-deps

  function onStageChange(next: Stage) {
    // R-5 and R-6: a new stage brings its usual probability, and Won or Lost closes today.
    setValue("probability", PROBABILITY[next]);
    if (next === "Won" || next === "Lost") setValue("close_date", todayIso());
  }

  return (
    <Drawer title={deal ? "Edit deal" : "Add deal"} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit((data) => save.mutate({ id: deal?.id, data }, { onSuccess: onClose }))}>
        <Field label="Name" htmlFor="d-name" error={errors.name?.message}>
          <input id="d-name" {...register("name")} aria-invalid={!!errors.name} />
        </Field>
        <Field label="Organization" htmlFor="d-org" error={errors.organization_id?.message}>
          <select id="d-org" {...register("organization_id", { setValueAs: (v) => (v === "" ? undefined : Number(v)) })} aria-invalid={!!errors.organization_id}>
            <option value="">Choose an organization</option>
            {orgs.data?.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Main contact" htmlFor="d-contact">
          <select id="d-contact" {...register("contact_id", { setValueAs: (v) => (v === "" || v == null ? null : Number(v)) })} disabled={!orgId}>
            <option value="">{orgId ? "No main contact" : "Choose an organization first"}</option>
            {available.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="row-2">
          <Field label="Stage" htmlFor="d-stage">
            <select id="d-stage" {...register("stage", { onChange: (e) => onStageChange(e.target.value as Stage) })}>
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Probability (%)" htmlFor="d-prob" error={errors.probability?.message}>
            <input id="d-prob" type="number" {...register("probability", { valueAsNumber: true })} aria-invalid={!!errors.probability} />
          </Field>
        </div>
        <div className="row-2">
          <Field label="Value (USD)" htmlFor="d-value" error={errors.value?.message}>
            <input id="d-value" type="number" {...register("value", { valueAsNumber: true })} aria-invalid={!!errors.value} />
          </Field>
          <Field label="Close date" htmlFor="d-close" error={errors.close_date?.message}>
            <input id="d-close" type="date" {...register("close_date")} aria-invalid={!!errors.close_date} />
          </Field>
        </div>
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
