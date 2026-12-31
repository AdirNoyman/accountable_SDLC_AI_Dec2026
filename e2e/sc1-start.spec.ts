import { expect, openSection, test } from "./helpers";

test("SC 1: a fresh start lands on the dashboard and every section shows sample data", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Good (morning|afternoon|evening)/);
  await expect(page.getByTestId("tile")).toHaveCount(4);
  await expect(page.getByTestId("follow-up").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Recent activity" }).getByRole("listitem")).toHaveCount(10);

  const sections: [Parameters<typeof openSection>[1], string, number][] = [
    ["Orgs", "Organizations", 12],
    ["People", "Contacts", 30],
    ["Deals", "Deals", 25],
  ];
  for (const [label, heading, rows] of sections) {
    await openSection(page, label);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator("tbody tr")).toHaveCount(rows);
  }
  await openSection(page, "Pipeline");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pipeline");
  await expect(page.getByTestId("deal-card")).toHaveCount(25);
});
