import { useState } from "react";
import { useDeleteActivity, useSaveActivity } from "../api/hooks";
import type { Activity } from "../api/types";
import { todayIso } from "../lib/format";
import type { TimelineEntry } from "../lib/timeline";
import { ActivityForm } from "./ActivityForm";
import { ConfirmDialog } from "./ConfirmDialog";
import { Timeline } from "./Timeline";

interface Props {
  parent: { contact_id: number } | { deal_id: number };
  entries: TimelineEntry[];
  today?: string;
}

/** The timeline panel with its Log activity button, edit form and delete dialog. */
export function ActivityTimeline({ parent, entries, today = todayIso() }: Props) {
  const [form, setForm] = useState<{ activity?: Activity } | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const save = useSaveActivity();
  const remove = useDeleteActivity();

  return (
    <section className="panel" aria-label="Timeline">
      <div className="panel-head">
        <h2>Timeline</h2>
        <button type="button" className="btn small" onClick={() => setForm({})}>
          Log activity
        </button>
      </div>
      <Timeline
        entries={entries}
        today={today}
        onEdit={(activity) => setForm({ activity })}
        onDelete={setDeleting}
        onMarkDone={(a) => save.mutate({ id: a.id, data: { follow_up_done: true } })}
      />
      {form && <ActivityForm parent={parent} activity={form.activity} onClose={() => setForm(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete this entry?"
          message={`"${deleting.description}" will be removed from the timeline. This cannot be undone.`}
          busy={remove.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        />
      )}
    </section>
  );
}
