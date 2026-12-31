import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { Activity } from "../api/types";
import { mergeContactTimeline, sortTimeline } from "../lib/timeline";
import { deal } from "../test/utils";
import { Timeline } from "./Timeline";

function activity(over: Partial<Activity> & { id: number }): Activity {
  return {
    type: "note",
    contact_id: 1,
    deal_id: null,
    description: `Entry ${over.id}`,
    occurred_at: "2026-06-01T09:00:00",
    follow_up_date: null,
    follow_up_done: false,
    parent_type: "contact",
    parent_id: 1,
    parent_name: "Ann",
    overdue: false,
    ...over,
  };
}

const show = (entries: ReturnType<typeof sortTimeline>, handlers = {}) =>
  render(
    <MemoryRouter>
      <Timeline entries={entries} today="2026-06-15" onEdit={() => {}} onDelete={() => {}} onMarkDone={() => {}} {...handlers} />
    </MemoryRouter>,
  );

describe("Timeline", () => {
  it("orders entries newest first", () => {
    const entries = sortTimeline([
      activity({ id: 1, occurred_at: "2026-06-01T09:00:00" }),
      activity({ id: 2, occurred_at: "2026-06-10T09:00:00" }),
      activity({ id: 3, occurred_at: "2026-06-05T09:00:00" }),
    ]);
    show(entries);
    expect(screen.getAllByRole("listitem").map((li) => within(li).getByText(/Entry/).textContent)).toEqual(["Note: Entry 2", "Note: Entry 3", "Note: Entry 1"]);
  });

  it("shows stage entries without an edit action, but with delete", () => {
    show(sortTimeline([activity({ id: 1, type: "stage_change", description: "Moved from New to Won", contact_id: null, deal_id: 4, parent_type: "deal" }), activity({ id: 2, type: "call" })]));
    const items = screen.getAllByRole("listitem");
    const stage = items.find((li) => li.dataset.type === "stage_change")!;
    const call = items.find((li) => li.dataset.type === "call")!;
    expect(within(stage).queryByRole("button", { name: /Edit/ })).toBeNull();
    expect(within(stage).getByRole("button", { name: /Delete/ })).toBeInTheDocument();
    expect(within(call).getByRole("button", { name: "Edit call" })).toBeInTheDocument();
  });

  it("shows a follow-up with its state and lets it be marked done", async () => {
    const onMarkDone = vi.fn();
    const open = activity({ id: 1, follow_up_date: "2026-06-12", overdue: true });
    const done = activity({ id: 2, follow_up_date: "2026-06-12", follow_up_done: true });
    show(sortTimeline([open, done]), { onMarkDone });
    expect(screen.getByText("Follow-up 3 days late")).toBeInTheDocument();
    expect(screen.getByText("Follow-up done")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Mark done" })).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Mark done" }));
    expect(onMarkDone).toHaveBeenCalledWith(open);
  });

  it("says what to do when empty", () => {
    show([]);
    expect(screen.getByText(/Nothing logged yet/)).toBeInTheDocument();
  });
});

describe("contact timeline merge (concern 4)", () => {
  const own = [activity({ id: 1, occurred_at: "2026-06-03T09:00:00", description: "Own note" })];
  const viaDeal = deal({ id: 7, name: "Big renewal" });
  const dealActs = [
    activity({ id: 2, occurred_at: "2026-06-05T09:00:00", description: "Deal call", contact_id: null, deal_id: 7, parent_type: "deal", parent_id: 7, parent_name: "Big renewal" }),
    activity({ id: 3, occurred_at: "2026-06-01T09:00:00", description: "Deal email", contact_id: null, deal_id: 7, parent_type: "deal", parent_id: 7 }),
  ];
  const merged = mergeContactTimeline(own, [{ deal: viaDeal, activities: dealActs }]);

  it("combines own and deal activities, newest first, labelled with the deal", () => {
    expect(merged.map((e) => e.description)).toEqual(["Deal call", "Own note", "Deal email"]);
    expect(merged[0].viaDeal).toEqual({ id: 7, name: "Big renewal" });
    expect(merged[1].viaDeal).toBeUndefined();
  });

  it("renders deal entries read-only with a link to the deal", () => {
    show(merged);
    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first).getByRole("link", { name: "Big renewal" })).toHaveAttribute("href", "/deals/7");
    expect(within(first).queryByRole("button")).toBeNull();
    expect(within(second).getAllByRole("button").length).toBe(2);
  });
});
