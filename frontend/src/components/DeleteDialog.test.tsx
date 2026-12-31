import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { describeContactDelete, describeDealDelete, describeOrganizationDelete } from "../lib/impact";
import { mockApi, renderApp } from "../test/utils";
import { ConfirmDialog } from "./ConfirmDialog";
import { DeleteDialog } from "./DeleteDialog";

describe("confirm dialog", () => {
  it("shows the message it is given and asks before anything happens", async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    renderApp(<ConfirmDialog title="Delete Acme?" message="This also deletes 3 contacts, 2 deals and 14 activities." onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole("alertdialog", { name: "Delete Acme?" })).toBeInTheDocument();
    expect(screen.getByText(/3 contacts, 2 deals and 14 activities/)).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalled();
  });
  it("closes on Escape", async () => {
    const onCancel = vi.fn();
    renderApp(<ConfirmDialog title="t" message="m" onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalled();
  });
});

describe("delete dialog", () => {
  it("states the counts from the delete-impact endpoint, then deletes on confirm", async () => {
    const calls = mockApi({
      "GET /api/organizations/5/delete-impact": { name: "Acme", contacts: 3, deals: 2, activities: 14 },
      "DELETE /api/organizations/5": { json: {} },
      "GET /api/organizations": [],
    });
    const onDeleted = vi.fn();
    renderApp(<DeleteDialog kind="organizations" id={5} onClose={() => {}} onDeleted={onDeleted} />);
    expect(await screen.findByText("Delete Acme?")).toBeInTheDocument();
    expect(screen.getByText(/This also deletes 3 contacts, 2 deals and 14 activities\./)).toBeInTheDocument();
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(calls.some((c) => c.method === "DELETE" && c.path === "/api/organizations/5")).toBe(true);
  });
});

describe("impact wording", () => {
  it("handles singular and plural", () => {
    expect(describeOrganizationDelete({ name: "A", contacts: 1, deals: 1, activities: 1 })).toBe("This also deletes 1 contact, 1 deal and 1 activity. This cannot be undone.");
    expect(describeOrganizationDelete({ name: "A", contacts: 0, deals: 0, activities: 0 })).toContain("0 contacts, 0 deals and 0 activities");
  });
  it("says what happens to deals when a contact goes", () => {
    expect(describeContactDelete({ name: "C", activities: 2, deals: 1 })).toBe("This also deletes 2 activities. 1 deal will stay, with no main contact. This cannot be undone.");
    expect(describeContactDelete({ name: "C", activities: 0, deals: 0 })).toContain("No deals have this person");
  });
  it("counts a deal's activities", () => {
    expect(describeDealDelete({ name: "D", activities: 4 })).toBe("This also deletes 4 activities. This cannot be undone.");
  });
});
