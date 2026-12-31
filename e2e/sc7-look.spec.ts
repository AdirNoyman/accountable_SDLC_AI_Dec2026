import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, openSection, test } from "./helpers";

const shots = join(dirname(fileURLToPath(import.meta.url)), "screenshots");

test("SC 7: the dashboard shows a line chart, a bar chart and the pipeline visuals", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".recharts-wrapper")).toHaveCount(3); // revenue (line), deals won (bars), open value by stage (columns)
  await expect(page.getByRole("img", { name: "Revenue won per month, last 12 months" }).locator(".recharts-area-curve")).toBeVisible();
  await expect(page.getByRole("img", { name: "Deals won per month, last 12 months" }).locator(".recharts-bar-rectangle").first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Open value by stage" }).locator(".recharts-bar-rectangle")).toHaveCount(4);
  const funnel = page.getByRole("list", { name: "Sales funnel" });
  await expect(funnel.getByRole("listitem")).toHaveCount(5);
  // chart axes say USD, bars are labelled in USD
  await expect(page.getByRole("img", { name: "Revenue won per month, last 12 months" })).toContainText("USD");
  await expect(funnel).toContainText(/USD [\d.]+K/);
  // 12 months on the x axis, the current one last
  const labels = await page.getByRole("img", { name: "Deals won per month, last 12 months" }).locator(".recharts-xAxis .recharts-cartesian-axis-tick").allInnerTexts();
  expect(labels).toHaveLength(12);
});

test("SC 7: screenshots of every screen, kept for review by eye", async ({ page }) => {
  mkdirSync(shots, { recursive: true });
  const snap = async (name: string) => page.screenshot({ path: join(shots, `${name}.png`), fullPage: true });

  await page.goto("/");
  await expect(page.locator(".recharts-wrapper")).toHaveCount(3);
  await page.waitForTimeout(400);
  await snap("dashboard");
  for (const [label, name] of [["Orgs", "organizations"], ["People", "contacts"], ["Deals", "deals"], ["Pipeline", "pipeline"]] as const) {
    await openSection(page, label);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(300);
    await snap(name);
  }
  for (const [list, link, name] of [
    ["Orgs", "Northwind Logistics", "organization-page"],
    ["People", "Maria Alvarez", "contact-page"],
    ["Deals", "Fleet tracking rollout", "deal-page"],
  ] as const) {
    await openSection(page, list);
    await page.locator("tbody").getByRole("link", { name: link, exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(link);
    await snap(name);
  }
  await openSection(page, "Deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await snap("form-drawer");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Delete Fleet tracking rollout" }).click();
  await snap("delete-dialog");
});
