import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSaveActivity } from "../api/hooks";
import type { Activity } from "../api/types";
import { nowLocalIso } from "../lib/format";
import { Drawer } from "./Drawer";
import { Field } from "./Field";

export const activitySchema = z.object({
  type: z.enum(["note", "call", "email"]),
  description: z.string().trim().min(1, "Description is required."),
  occurred_at: z.string().min(1, "Enter when it happened."),
  follow_up_date: z.string(),
  follow_up_done: z.boolean(),
});
type Values = z.infer<typeof activitySchema>;

interface Props {
  parent: { contact_id: number } | { deal_id: number };
  activity?: Activity;
  onClose: () => void;
}

export function ActivityForm({ parent, activity, onClose }: Props) {
  const save = useSaveActivity();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: (activity?.type as Values["type"]) ?? "note",
      description: activity?.description ?? "",
      occurred_at: activity ? activity.occurred_at.slice(0, 16) : nowLocalIso(),
      follow_up_date: activity?.follow_up_date ?? "",
      follow_up_done: activity?.follow_up_done ?? false,
    },
  });
  const hasFollowUp = !!watch("follow_up_date");

  function submit(v: Values) {
    const data = {
      type: v.type,
      description: v.description,
      occurred_at: v.occurred_at,
      follow_up_date: v.follow_up_date || null,
      follow_up_done: v.follow_up_date ? v.follow_up_done : false,
    };
    save.mutate({ id: activity?.id, data: activity ? data : { ...data, ...parent } }, { onSuccess: onClose });
  }

  return (
    <Drawer title={activity ? "Edit activity" : "Log activity"} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit(submit)}>
        <div className="row-2">
          <Field label="Type" htmlFor="a-type">
            <select id="a-type" {...register("type")}>
              <option value="note">Note</option>
              <option value="call">Call</option>
              <option value="email">Email</option>
            </select>
          </Field>
          <Field label="When it happened" htmlFor="a-when" error={errors.occurred_at?.message}>
            <input id="a-when" type="datetime-local" {...register("occurred_at")} aria-invalid={!!errors.occurred_at} />
          </Field>
        </div>
        <Field label="Description" htmlFor="a-desc" error={errors.description?.message}>
          <textarea id="a-desc" {...register("description")} aria-invalid={!!errors.description} />
        </Field>
        <Field label="Follow-up date (optional)" htmlFor="a-follow">
          <input id="a-follow" type="date" {...register("follow_up_date")} />
        </Field>
        {activity && hasFollowUp && (
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" {...register("follow_up_done")} /> Follow-up is done
          </label>
        )}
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
