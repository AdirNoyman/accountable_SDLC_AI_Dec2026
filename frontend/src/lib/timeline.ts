import type { Activity, Deal } from "../api/types";

export interface TimelineEntry extends Activity {
  /** Set on entries that belong to a deal shown on a contact's page: read-only, labelled with the deal. */
  viaDeal?: { id: number; name: string };
}

function newestFirst(a: Activity, b: Activity) {
  return b.occurred_at.localeCompare(a.occurred_at) || b.id - a.id;
}

/** Concern 4: a contact's timeline holds their own activities plus those of deals where they are the main contact. */
export function mergeContactTimeline(own: Activity[], dealActivities: { deal: Deal; activities: Activity[] }[]): TimelineEntry[] {
  const viaDeals: TimelineEntry[] = dealActivities.flatMap(({ deal, activities }) =>
    activities.map((a) => ({ ...a, viaDeal: { id: deal.id, name: deal.name } })),
  );
  return [...own, ...viaDeals].sort(newestFirst);
}

export function sortTimeline(entries: Activity[]): TimelineEntry[] {
  return [...entries].sort(newestFirst);
}
