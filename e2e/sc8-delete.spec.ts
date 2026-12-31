import { api, expect, money, test, today } from "./helpers";

test("SC 8: deleting an organization states the counts, then removes its contacts, deals and activities", async ({ page, request }) => {
  const orgs = await api.get(request, "/organizations");
  const org = orgs.find((o: any) => o.name === "Meridian Health Group");
  const impact = await api.get(request, `/organizations/${org.id}/delete-impact`);
  expect(impact.contacts).toBe(3);
  expect(impact.deals).toBeGreaterThanOrEqual(3);
  expect(impact.activities).toBeGreaterThan(0);
  const before = {
    contacts: (await api.get(request, "/contacts")).length,
    deals: (await api.get(request, "/deals")).length,
    activities: (await api.get(request, "/activities")).length,
  };

  await page.goto("/organizations");
  await page.getByRole("button", { name: "Delete Meridian Health Group" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(`${impact.contacts} contacts, ${impact.deals} deals and ${impact.activities} activities`);
  // nothing has been deleted yet
  expect((await api.get(request, "/organizations")).length).toBe(12);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("link", { name: "Meridian Health Group" })).toHaveCount(0);

  expect((await api.get(request, "/contacts")).length).toBe(before.contacts - impact.contacts);
  expect((await api.get(request, "/deals")).length).toBe(before.deals - impact.deals);
  expect((await api.get(request, "/activities")).length).toBe(before.activities - impact.activities);
  const names = (await api.get(request, "/contacts")).map((c: any) => c.organization_name);
  expect(names).not.toContain("Meridian Health Group");
});

test("SC 8: deleting from the organization's own page leaves for the list", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Copperleaf Foods" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("This also deletes 2 contacts");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Organizations");
  await expect(page.getByRole("link", { name: "Copperleaf Foods" })).toHaveCount(0);
});

test("SC 8: moving a deal to Won sets today's date and the dashboard uses it", async ({ page, request }) => {
  const deal = (await api.get(request, "/deals")).find((d: any) => d.name === "Compliance workflow");
  expect(deal.close_date < today()).toBe(true); // it was late
  const before = await api.get(request, "/dashboard");

  await page.goto("/deals");
  await page.getByRole("link", { name: "Compliance workflow" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Stage").selectOption("Won");
  await expect(page.getByRole("dialog").getByLabel("Close date")).toHaveValue(today());
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const saved = await api.get(request, `/deals/${deal.id}`);
  expect(saved).toMatchObject({ stage: "Won", close_date: today(), late: false, probability: 100 });
  const after = await api.get(request, "/dashboard");
  expect(after.monthly.at(-1).revenue).toBe(before.monthly.at(-1).revenue + deal.value);
  expect(after.monthly.at(-1).deals).toBe(before.monthly.at(-1).deals + 1);

  // the close date can still be edited afterwards
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Close date").fill("2020-02-02");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await api.get(request, `/deals/${deal.id}`)).close_date).toBe("2020-02-02");

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
  await expect(page.getByTestId("tile").filter({ hasText: "Won, 12 months" }).locator(".n")).toHaveText(money(before.tiles.revenue_won));
});
