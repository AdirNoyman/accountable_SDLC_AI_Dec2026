import type { Page } from "@playwright/test";
import { api, daysFromToday, expect, test } from "./helpers";

async function logActivity(page: Page, type: "Note" | "Call" | "Email", description: string, followUp?: string) {
  await page.getByRole("button", { name: "Log activity" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Type").selectOption({ label: type });
  await dialog.getByLabel("Description").fill(description);
  if (followUp) await dialog.getByLabel("Follow-up date (optional)").fill(followUp);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
}
const timeline = (page: Page) => page.getByRole("region", { name: "Timeline" }).getByRole("listitem");

test("SC 5: a note, call and email logged on a contact appear newest first, with their follow-ups", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Priya Nair" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Priya Nair");
  const before = await timeline(page).count();

  await logActivity(page, "Note", "Prefers email over calls");
  await logActivity(page, "Call", "Talked through pricing", daysFromToday(3));
  await logActivity(page, "Email", "Sent the proposal", daysFromToday(-1));

  await expect(timeline(page)).toHaveCount(before + 3);
  await expect(timeline(page).nth(0)).toContainText("Email: Sent the proposal");
  await expect(timeline(page).nth(0)).toContainText("Follow-up 1 day late");
  await expect(timeline(page).nth(1)).toContainText("Call: Talked through pricing");
  await expect(timeline(page).nth(1)).toContainText("Follow-up");
  await expect(timeline(page).nth(2)).toContainText("Note: Prefers email over calls");

  // edit and mark done from the timeline
  await timeline(page).nth(2).getByRole("button", { name: "Edit note" }).click();
  await page.getByRole("dialog").getByLabel("Description").fill("Prefers email, never calls");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(timeline(page).nth(2)).toContainText("Prefers email, never calls");
  await timeline(page).nth(0).getByRole("button", { name: "Mark done" }).click();
  await expect(timeline(page).nth(0)).toContainText("Follow-up done");

  // still there after a refresh
  await page.reload();
  await expect(timeline(page)).toHaveCount(before + 3);
  await expect(timeline(page).nth(0)).toContainText("Follow-up done");
});

test("SC 5: activities logged on a deal appear in its timeline, and a stage change adds its own entry", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("link", { name: "Course booking platform" }).click();
  await logActivity(page, "Call", "Intro call with the dean", daysFromToday(2));
  await expect(timeline(page).first()).toContainText("Call: Intro call with the dean");

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Stage").selectOption("Qualified");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(timeline(page).first()).toContainText("Moved from New to Qualified");
  await expect(timeline(page).nth(1)).toContainText("Intro call with the dean");

  // and in the dashboard's recent activity
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  const recent = page.getByRole("region", { name: "Recent activity" }).getByRole("listitem");
  await expect(recent.first()).toContainText("Moved from New to Qualified on Course booking platform");
  await expect(recent).toHaveCount(10);
});

test("SC 5: a follow-up shows on the dashboard until it is marked done", async ({ page, request }) => {
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Priya Nair" }).click();
  await logActivity(page, "Call", "Zeta follow-up call", daysFromToday(2));

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  const total = (await api.get(request, "/dashboard")).follow_ups.length;
  // the first five cards are the overdue ones; the rest sit behind the link
  await page.getByRole("button", { name: `Show all ${total} follow-ups` }).click();
  const card = page.getByTestId("follow-up").filter({ hasText: "Zeta follow-up call" });
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-overdue", "false");

  await card.getByRole("button", { name: /Mark done/ }).click();
  await expect(card).toHaveCount(0);
  expect((await api.get(request, "/dashboard")).follow_ups.length).toBe(total - 1);
  await page.reload();
  await expect(page.getByTestId("follow-up").filter({ hasText: "Zeta follow-up call" })).toHaveCount(0);
});

test("SC 5: overdue follow-ups are marked and come first", async ({ page, request }) => {
  await page.goto("/");
  const dash = await api.get(request, "/dashboard");
  const overdue = dash.follow_ups.filter((f: any) => f.overdue);
  expect(overdue.length).toBeGreaterThanOrEqual(4);
  await expect(page.getByTestId("follow-up")).toHaveCount(5);
  await expect(page.getByTestId("follow-up").first()).toHaveAttribute("data-overdue", "true");
  await expect(page.getByTestId("overdue-line")).toContainText("overdue");
  const first = page.getByTestId("follow-up").first();
  await expect(first).toContainText("days late");
});

test("SC 5: stage-change entries have no edit action but can be deleted", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("link", { name: "Fleet tracking rollout" }).click();
  const entry = timeline(page).filter({ hasText: "Moved from Negotiation to Won" });
  await expect(entry).toHaveCount(1);
  await expect(entry.getByRole("button", { name: /Edit/ })).toHaveCount(0);
  await entry.getByRole("button", { name: "Delete stage change" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Delete this entry?");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(entry).toHaveCount(0);
});
