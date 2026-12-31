import type { Page } from "@playwright/test";
import { api, daysFromToday, expect, money, test } from "./helpers";

const tile = (page: Page, label: string) => page.getByTestId("tile").filter({ hasText: label }).locator(".n");

/** The dashboard's four figures, worked out from the deals table the way a person would. */
function figuresFrom(deals: any[]) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const inRange = (iso: string) => iso.slice(0, 7) >= key(first) && iso.slice(0, 7) <= key(now);
  const open = deals.filter((d) => !["Won", "Lost"].includes(d.stage));
  const won = deals.filter((d) => d.stage === "Won" && inRange(d.close_date));
  return {
    open: open.reduce((s, d) => s + d.value, 0),
    expected: Math.round(open.reduce((s, d) => s + (d.value * d.probability) / 100, 0)),
    won: won.reduce((s, d) => s + d.value, 0),
    wonCount: won.length,
  };
}

test("SC 6: the dashboard's figures equal the figures worked out from the tables", async ({ page, request }) => {
  const f = figuresFrom(await api.get(request, "/deals"));
  await page.goto("/");
  await expect(tile(page, "Open pipeline")).toHaveText(money(f.open));
  await expect(tile(page, "Expected revenue")).toHaveText(money(f.expected));
  await expect(tile(page, "Won, 12 months")).toHaveText(money(f.won));
  await expect(tile(page, "Deals won")).toHaveText(String(f.wonCount));

  // the same totals sit on the pipeline board
  await page.goto("/pipeline");
  await expect(page.getByTestId("open-value")).toHaveText(money(f.open));
  await expect(page.getByTestId("open-expected")).toHaveText(money(f.expected));
});

test("SC 6: marking a deal Won raises revenue won and deals won", async ({ page, request }) => {
  const deals = await api.get(request, "/deals");
  const before = figuresFrom(deals);
  const target = deals.find((d: any) => d.name === "Revenue forecasting");
  expect(target.stage).toBe("New");

  await page.goto("/deals");
  await page.getByRole("button", { name: "Edit Revenue forecasting" }).click();
  await page.getByRole("dialog").getByLabel("Stage").selectOption("Won");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  await expect(tile(page, "Won, 12 months")).toHaveText(money(before.won + target.value));
  await expect(tile(page, "Deals won")).toHaveText(String(before.wonCount + 1));
  await expect(tile(page, "Open pipeline")).toHaveText(money(before.open - target.value));
  const after = figuresFrom(await api.get(request, "/deals"));
  expect(after.won).toBe(before.won + target.value);
});

test("SC 6: a new follow-up changes the dashboard", async ({ page, request }) => {
  const before = await api.get(request, "/dashboard");
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Priya Nair" }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByRole("dialog").getByLabel("Description").fill("Chase the signed form");
  await page.getByRole("dialog").getByLabel("Follow-up date (optional)").fill(daysFromToday(-4));
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  const after = await api.get(request, "/dashboard");
  expect(after.overdue_count).toBe(before.overdue_count + 1);
  expect(after.follow_ups.length).toBe(before.follow_ups.length + 1);
  await expect(page.getByTestId("overdue-line")).toContainText(after.overdue_count === 7 ? "Seven" : String(after.overdue_count));
  const recent = page.getByRole("region", { name: "Recent activity" }).getByRole("listitem").first();
  await expect(recent).toContainText("Chase the signed form");
});

test("SC 6: Mark done on a card updates the list and the line at once", async ({ page, request }) => {
  const before = await api.get(request, "/dashboard");
  await page.goto("/");
  const first = page.getByTestId("follow-up").first();
  const text = await first.locator(".text").innerText();
  const same = page.getByTestId("follow-up").filter({ hasText: text });
  const count = await same.count();
  await first.getByRole("button", { name: /Mark done/ }).click();
  await expect(same).toHaveCount(count - 1);
  const after = await api.get(request, "/dashboard");
  expect(after.overdue_count).toBe(before.overdue_count - 1);
});
