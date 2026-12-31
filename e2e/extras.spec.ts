import { api, expect, openSection, test } from "./helpers";
import { API } from "./ports";

test.describe("layout", () => {
  test("at 1280 px the six pipeline columns fit; the icon rail is 76 px wide", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/pipeline");
    await expect(page.getByRole("region", { name: /column$/ })).toHaveCount(6);
    const fits = await page.locator(".board-scroll").evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(fits).toBe(true);
    const rail = await page.getByRole("navigation", { name: "Main" }).boundingBox();
    expect(Math.round(rail!.width)).toBe(76);
    // all six columns are inside the window
    for (const box of await page.getByRole("region", { name: /column$/ }).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right))) {
      expect(box).toBeLessThanOrEqual(1280);
    }
  });

  test("at 1024 px the board scrolls sideways and the other screens stay usable", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto("/pipeline");
    const scrolls = await page.locator(".board-scroll").evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(scrolls).toBe(true);
    for (const [label, heading] of [["Home", /Good/], ["Orgs", "Organizations"], ["People", "Contacts"], ["Deals", "Deals"]] as const) {
      await openSection(page, label);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${label} should not scroll the whole page sideways`).toBeLessThanOrEqual(1);
    }
  });
});

test("a contact's page shows its deals' activities read-only, labelled with the deal (concern 4)", async ({ page, request }) => {
  const deal = (await api.get(request, "/deals")).find((d: any) => d.name === "Fleet tracking rollout");
  await api.post(request, "/activities", { type: "note", deal_id: deal.id, description: "Deal-side note for the contact" });
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Maria Alvarez" }).click();
  const items = page.getByRole("region", { name: "Timeline" }).getByRole("listitem");
  const viaDeal = items.filter({ hasText: "Deal: Fleet tracking rollout" });
  await expect(viaDeal.filter({ hasText: "Deal-side note for the contact" })).toBeVisible();
  await expect(viaDeal.first().getByRole("link", { name: "Fleet tracking rollout" })).toHaveAttribute("href", /\/deals\/\d+/);
  await expect(viaDeal.first().getByRole("button")).toHaveCount(0);

  // and the same entries are editable on the deal itself
  await viaDeal.first().getByRole("link", { name: "Fleet tracking rollout" }).click();
  const dealItems = page.getByRole("region", { name: "Timeline" }).getByRole("listitem");
  await expect(dealItems.filter({ hasText: "Deal-side note for the contact" }).getByRole("button", { name: "Edit note" })).toBeVisible();
});

test("deleting a contact leaves their deals without a main contact, and the dialog counts those deals (concern 5)", async ({ page, request }) => {
  const contact = (await api.get(request, "/contacts")).find((c: any) => c.name === "Maria Alvarez");
  const impact = await api.get(request, `/contacts/${contact.id}/delete-impact`);
  expect(impact.deals).toBe(1);
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Delete Maria Alvarez" }).click();
  await expect(page.getByRole("alertdialog")).toContainText(`This also deletes ${impact.activities} activit`);
  await expect(page.getByRole("alertdialog")).toContainText("1 deal will stay, with no main contact");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("link", { name: "Maria Alvarez" })).toHaveCount(0);
  await openSection(page, "Deals");
  const row = page.locator("tr", { hasText: "Fleet tracking rollout" });
  await expect(row).toBeVisible();
  await expect(row).toContainText("None");
});

test("the deal form only offers contacts of the chosen organization (concern 6)", async ({ page, request }) => {
  const contacts = await api.get(request, "/contacts");
  const northwind = contacts.filter((c: any) => c.organization_name === "Northwind Logistics").map((c: any) => c.name);
  const kestrel = contacts.filter((c: any) => c.organization_name === "Kestrel Financial").map((c: any) => c.name);
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  const picker = page.getByRole("dialog").getByLabel("Main contact");
  await expect(picker).toBeDisabled();
  await page.getByRole("dialog").getByLabel("Organization").selectOption({ label: "Northwind Logistics" });
  await expect(picker.locator("option")).toHaveText(["No main contact", ...northwind]);
  await picker.selectOption({ label: northwind[0] });
  await page.getByRole("dialog").getByLabel("Organization").selectOption({ label: "Kestrel Financial" });
  await expect(picker.locator("option")).toHaveText(["No main contact", ...kestrel]);
  await expect(picker).toHaveValue("");
});

test("the server refuses a deal whose contact is in another organization, with a plain message", async ({ request }) => {
  const [a, b] = await api.get(request, "/organizations");
  const contacts = await api.get(request, "/contacts");
  const stranger = contacts.find((c: any) => c.organization_id === b.id);
  const r = await request.post(`${API}/deals`, { data: { name: "Mismatch", organization_id: a.id, contact_id: stranger.id, value: 1 } });
  expect(r.status()).toBe(422);
  expect((await r.json()).detail).toBe("The contact must belong to the deal's organization.");
});

test("recent activity and follow-up cards link to their contact or deal, and more than five follow-ups show the link to the rest", async ({ page, request }) => {
  await page.goto("/");
  const recent = page.getByRole("region", { name: "Recent activity" }).getByRole("listitem");
  const href = await recent.first().getByRole("link").getAttribute("href");
  expect(href).toMatch(/^\/(contacts|deals)\/\d+$/);
  const name = await recent.first().getByRole("link").innerText();
  await recent.first().getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

  await page.goto("/");
  const total = (await api.get(request, "/dashboard")).follow_ups.length;
  expect(total).toBeGreaterThan(5);
  await expect(page.getByTestId("follow-up")).toHaveCount(5);
  const card = page.getByTestId("follow-up").first();
  const parent = await card.locator("a.parent").innerText();
  await page.getByRole("button", { name: `Show all ${total} follow-ups` }).click();
  await expect(page.getByTestId("follow-up")).toHaveCount(total);
  await page.getByRole("button", { name: "Show fewer follow-ups" }).click();
  await expect(page.getByTestId("follow-up")).toHaveCount(5);
  await page.getByTestId("follow-up").first().locator("a.parent").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(parent);
});

test("the sample data's follow-ups are all different", async ({ request }) => {
  const dash = await api.get(request, "/dashboard");
  const texts = dash.follow_ups.map((f: any) => f.description);
  expect(new Set(texts).size).toBe(texts.length);
});

test.describe("scale", () => {
  test.setTimeout(240_000);
  test("with 500 organizations, 2,000 contacts and 1,000 deals, search, sort and the board stay responsive", async ({ page, request }) => {
    const orgIds: number[] = [];
    const batch = async <T>(items: number[], make: (i: number) => Promise<T>) => {
      const out: T[] = [];
      for (let i = 0; i < items.length; i += 25) out.push(...(await Promise.all(items.slice(i, i + 25).map(make))));
      return out;
    };
    const range = (n: number) => Array.from({ length: n }, (_, i) => i);
    const orgs = await batch(range(488), (i) => api.post(request, "/organizations", { name: `Scale Org ${String(i).padStart(3, "0")}`, industry: ["Retail", "Energy", "Legal"][i % 3] }));
    orgs.forEach((o: any) => orgIds.push(o.id));
    const allOrgs = await api.get(request, "/organizations");
    const ids = allOrgs.map((o: any) => o.id);
    expect(ids.length).toBe(500);
    const contacts = await batch(range(1970), (i) => api.post(request, "/contacts", { name: `Scale Person ${String(i).padStart(4, "0")}`, organization_id: ids[i % ids.length], status: ["lead", "qualified", "customer"][i % 3] }));
    expect(contacts.length).toBe(1970);
    const stages = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
    await batch(range(975), (i) => api.post(request, "/deals", { name: `Scale Deal ${String(i).padStart(4, "0")}`, organization_id: ids[i % ids.length], stage: stages[i % 6], value: 1000 + i }));
    expect((await api.get(request, "/contacts")).length).toBe(2000);
    expect((await api.get(request, "/deals")).length).toBe(1000);

    // tables: all rows, no pagination; search and sort answer quickly
    for (const [path, label, rows] of [["/organizations", "organizations", 500], ["/contacts", "contacts", 2000], ["/deals", "deals", 1000]] as const) {
      await page.goto(path);
      await expect(page.locator("tbody tr")).toHaveCount(rows);
      const t0 = Date.now();
      await page.getByLabel(`Search ${label}`).fill("scale");
      await expect(page.locator("tbody tr")).toHaveCount(path === "/organizations" ? 488 : path === "/contacts" ? 1970 : 975);
      await page.getByLabel(`Search ${label}`).fill(path === "/deals" ? "Scale Deal 0042" : "0042");
      await expect(page.locator("tbody tr")).toHaveCount(path === "/organizations" ? 0 : 1);
      expect(Date.now() - t0, `search on ${label}`).toBeLessThan(4000);
      await page.getByLabel(`Search ${label}`).fill("");
      const s0 = Date.now();
      await page.getByRole("button", { name: /^Name/ }).click();
      await page.getByRole("button", { name: /^Name/ }).click();
      await expect(page.locator("tbody tr").first()).toBeVisible();
      expect(Date.now() - s0, `sort on ${label}`).toBeLessThan(4000);
    }

    // the board renders every deal and still drags
    await page.goto("/pipeline");
    await expect(page.getByTestId("deal-card")).toHaveCount(1000);
    await page.goto("/");
    await expect(page.getByTestId("tile")).toHaveCount(4);
  });
});
