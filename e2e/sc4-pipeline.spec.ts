import { api, cardNames, column, dragTo, expect, openSection, test, today } from "./helpers";

async function box(loc: import("@playwright/test").Locator) {
  return (await loc.boundingBox())!;
}

test("SC 4: dragging to another column changes stage and probability, and the totals change at once", async ({ page, request }) => {
  await page.goto("/pipeline");
  const card = column(page, "New").getByTestId("deal-card").filter({ hasText: "Course booking platform" });
  await expect(card).toBeVisible();

  const text = async (stage: string, id: string) => (await column(page, stage).getByTestId(id).innerText()).trim();
  const beforeNew = { count: await text("New", "count"), value: await text("New", "value") };
  const expectedBefore = await page.getByTestId("open-expected").innerText();
  const deal = (await api.get(request, "/deals")).find((d: any) => d.name === "Course booking platform");
  expect(deal).toMatchObject({ stage: "New", probability: 10 });

  // hold the server's answer back, so what we see next is the board's own update
  await page.route("**/api/deals/*/move", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });

  const target = await box(column(page, "Qualified").getByTestId("deal-card").first());
  await dragTo(page, card, target.x + target.width / 2, target.y + 4);

  // before the server has answered:
  await expect(column(page, "Qualified").getByTestId("count")).toHaveText("4");
  await expect(column(page, "New").getByTestId("count")).toHaveText("3");
  expect(await text("New", "value")).not.toBe(beforeNew.value);
  expect(await text("New", "count")).not.toBe(beforeNew.count);
  // New (10%) to Qualified (25%): open value is the same, expected revenue rises
  await expect(page.getByTestId("open-expected")).not.toHaveText(expectedBefore);
  expect(await cardNames(page, "Qualified")).toContain("Course booking platform");

  // after it:
  await expect.poll(async () => (await api.get(request, "/deals")).find((d: any) => d.id === deal.id).stage).toBe("Qualified");
  const saved = (await api.get(request, "/deals")).find((d: any) => d.id === deal.id);
  expect(saved.probability).toBe(25);
  await expect(column(page, "Qualified").getByTestId("count")).toHaveText("4");

  // the deals list agrees
  await openSection(page, "Deals");
  const row = page.locator("tr", { hasText: "Course booking platform" });
  await expect(row).toContainText("Qualified");
  await expect(row).toContainText("25%");
});

test("SC 4: a card dropped higher or lower in its own column stays there after a refresh", async ({ page, request }) => {
  await page.goto("/pipeline");
  const original = await cardNames(page, "Negotiation");
  expect(original.length).toBe(3);

  // last card to the top
  const last = column(page, "Negotiation").getByTestId("deal-card").nth(2);
  const first = await box(column(page, "Negotiation").getByTestId("deal-card").first());
  await dragTo(page, last, first.x + first.width / 2, first.y + 4);
  const afterUp = [original[2], original[0], original[1]];
  await expect.poll(() => cardNames(page, "Negotiation")).toEqual(afterUp);
  await expect.poll(async () => (await api.get(request, "/deals")).filter((d: any) => d.stage === "Negotiation").map((d: any) => d.name)).toEqual(afterUp);
  await page.reload();
  await expect.poll(() => cardNames(page, "Negotiation")).toEqual(afterUp);

  // then the top card to the bottom
  const top = column(page, "Negotiation").getByTestId("deal-card").first();
  const bottom = await box(column(page, "Negotiation").getByTestId("deal-card").nth(2));
  await dragTo(page, top, bottom.x + bottom.width / 2, bottom.y + bottom.height - 4);
  const afterDown = [original[0], original[1], original[2]];
  await expect.poll(() => cardNames(page, "Negotiation")).toEqual(afterDown);
  await page.reload();
  await expect.poll(() => cardNames(page, "Negotiation")).toEqual(afterDown);
  // and nothing else about those deals changed
  const deals = (await api.get(request, "/deals")).filter((d: any) => d.stage === "Negotiation");
  expect(deals.map((d: any) => d.probability).sort()).toEqual([75, 75, 80].sort());
});

test("SC 4: a card dropped between two cards of another column lands between them", async ({ page }) => {
  await page.goto("/pipeline");
  const proposal = await cardNames(page, "Proposal");
  const card = column(page, "New").getByTestId("deal-card").first();
  const name = (await card.locator(".name").innerText()).trim();
  const second = await box(column(page, "Proposal").getByTestId("deal-card").nth(1));
  await dragTo(page, card, second.x + second.width / 2, second.y + 4);
  await expect.poll(() => cardNames(page, "Proposal")).toEqual([proposal[0], name, proposal[1], proposal[2]]);
  await page.reload();
  await expect.poll(() => cardNames(page, "Proposal")).toEqual([proposal[0], name, proposal[1], proposal[2]]);
});

test("SC 4: dragging to Won sets today's date and the probability", async ({ page, request }) => {
  await page.goto("/pipeline");
  const card = column(page, "Negotiation").getByTestId("deal-card").first();
  const name = (await card.locator(".name").innerText()).trim();
  const won = await box(column(page, "Won").getByTestId("deal-card").first());
  await dragTo(page, card, won.x + won.width / 2, won.y + 4);
  await expect.poll(async () => (await api.get(request, "/deals")).find((d: any) => d.name === name).stage).toBe("Won");
  const saved = (await api.get(request, "/deals")).find((d: any) => d.name === name);
  expect(saved).toMatchObject({ probability: 100, close_date: today(), late: false });
});

test("SC 4: a deal added in a column starts at that stage, at the bottom", async ({ page, request }) => {
  await page.goto("/pipeline");
  const before = await cardNames(page, "Proposal");
  await page.getByRole("button", { name: "Add deal to Proposal" }).click();
  await expect(page.getByRole("dialog").getByLabel("Stage")).toHaveValue("Proposal");
  await expect(page.getByRole("dialog").getByLabel("Probability (%)")).toHaveValue("50");
  await page.getByLabel("Name").fill("Column-made deal");
  await page.getByLabel("Organization").selectOption({ label: "Kestrel Financial" });
  await page.getByLabel("Value (USD)").fill("12000");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect.poll(() => cardNames(page, "Proposal")).toEqual([...before, "Column-made deal"]);
  const saved = (await api.get(request, "/deals")).find((d: any) => d.name === "Column-made deal");
  expect(saved).toMatchObject({ stage: "Proposal", probability: 50 });
});

test("SC 4: late deals stand out on the board and in the table", async ({ page, request }) => {
  const late = (await api.get(request, "/deals")).filter((d: any) => d.late);
  expect(late.length).toBeGreaterThanOrEqual(3);
  await page.goto("/pipeline");
  await expect(page.getByTestId("deal-card").getByText("Late", { exact: true })).toHaveCount(late.length);
  for (const d of late) await expect(page.getByTestId("deal-card").filter({ hasText: d.name }).getByText("Late", { exact: true })).toBeVisible();
  await openSection(page, "Deals");
  await expect(page.locator("tbody").getByText("Late", { exact: true })).toHaveCount(late.length);
});

test("SC 4: a card can be moved with the keyboard", async ({ page, request }) => {
  await page.goto("/pipeline");
  const card = column(page, "New").getByTestId("deal-card").first();
  const name = (await card.locator(".name").innerText()).trim();
  await card.focus();
  await page.keyboard.press("Space"); // pick up
  // Right arrow moves the card along; it can take a second press to cross into the next column.
  for (let i = 0; i < 4; i++) {
    if ((await column(page, "Qualified").getByTestId("count").innerText()) === "4") break;
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(150);
  }
  await expect(column(page, "Qualified").getByTestId("count")).toHaveText("4");
  await page.keyboard.press("Space"); // drop
  await expect.poll(async () => (await api.get(request, "/deals")).find((d: any) => d.name === name).stage).toBe("Qualified");
  expect((await api.get(request, "/deals")).find((d: any) => d.name === name).probability).toBe(25);
  await expect(column(page, "Qualified").getByTestId("deal-card").filter({ hasText: name })).toBeVisible();
});

test("SC 4: keyboard drag can be cancelled with Escape", async ({ page, request }) => {
  await page.goto("/pipeline");
  const card = column(page, "New").getByTestId("deal-card").first();
  const name = (await card.locator(".name").innerText()).trim();
  await card.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(column(page, "New").getByTestId("count")).toHaveText("4");
  expect((await api.get(request, "/deals")).find((d: any) => d.name === name).stage).toBe("New");
});

test.describe("failed move", () => {
test.use({ allowedErrors: [/422/] }); // the browser logs the rejected request itself
test("SC 4: a failed move rolls back and shows the reason", async ({ page, request }) => {
  await page.goto("/pipeline");
  const before = await cardNames(page, "New");
  await page.route("**/api/deals/*/move", (route) =>
    route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ detail: "That move is not allowed." }) }),
  );
  const card = column(page, "New").getByTestId("deal-card").first();
  const target = await box(column(page, "Qualified").getByTestId("deal-card").first());
  await dragTo(page, card, target.x + target.width / 2, target.y + 4);
  await expect(page.getByText("That move is not allowed.")).toBeVisible();
  await expect.poll(() => cardNames(page, "New")).toEqual(before);
  expect((await api.get(request, "/deals")).filter((d: any) => d.stage === "New").length).toBe(before.length);
});
});
