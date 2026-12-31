import { api, expect, test } from "./helpers";

test("SC 3: contacts filter by status, together with search", async ({ page, request }) => {
  const contacts = await api.get(request, "/contacts");
  await page.goto("/contacts");
  await expect(page.locator("tbody tr")).toHaveCount(contacts.length);
  for (const [label, status] of [["Lead", "lead"], ["Qualified", "qualified"], ["Customer", "customer"]] as const) {
    await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: label }).click();
    const expected = contacts.filter((c: any) => c.status === status);
    await expect(page.locator("tbody tr")).toHaveCount(expected.length);
    await expect(page.locator(`tbody [data-status]:not([data-status='${status}'])`)).toHaveCount(0);
  }
  await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: "Lead" }).click();
  const leads = contacts.filter((c: any) => c.status === "lead");
  await page.getByLabel("Search contacts").fill(leads[0].organization_name);
  const both = leads.filter((c: any) => c.organization_name === leads[0].organization_name);
  await expect(page.locator("tbody tr")).toHaveCount(both.length);
  await page.getByRole("group", { name: "Filter by status" }).getByRole("button", { name: "All" }).click();
  const all = contacts.filter((c: any) => c.organization_name === leads[0].organization_name);
  await expect(page.locator("tbody tr")).toHaveCount(all.length);
});

test("SC 3: each record's page shows the records it is linked to", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Northwind Logistics" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Northwind Logistics");
  const contacts = page.getByRole("region", { name: "Contacts" });
  const deals = page.getByRole("region", { name: "Deals" });
  await expect(contacts.locator("tbody tr")).toHaveCount(3);
  await expect(deals.locator("tbody tr")).toHaveCount(2);

  await contacts.getByRole("link", { name: "Maria Alvarez" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Maria Alvarez");
  await expect(page.getByRole("region", { name: "Details" }).getByRole("link", { name: "Northwind Logistics" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Deals" }).getByRole("link", { name: "Fleet tracking rollout" })).toBeVisible();

  await page.getByRole("region", { name: "Deals" }).getByRole("link", { name: "Fleet tracking rollout" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fleet tracking rollout");
  const details = page.getByRole("region", { name: "Details" });
  await expect(details.getByRole("link", { name: "Northwind Logistics" })).toBeVisible();
  await details.getByRole("link", { name: "Maria Alvarez" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Maria Alvarez");

  // and back through the breadcrumbs
  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contacts");
});

test.describe("unknown record", () => {
  test.use({ allowedErrors: [/404/] }); // the browser logs the 404 it is shown on purpose
  test("SC 3: a deleted or unknown record shows a plain message", async ({ page }) => {
    await page.goto("/deals/99999");
    await expect(page.getByText("This deal was not found")).toBeVisible();
  });
});
