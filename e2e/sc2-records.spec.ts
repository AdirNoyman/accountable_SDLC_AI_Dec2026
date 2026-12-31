import { execFileSync, spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { api, expect, openSection, saveDrawer, test } from "./helpers";
import { DB_FILE } from "./ports";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

async function startSecondBackend(port: number) {
  const child = spawn("uv", ["run", "uvicorn", "app.asgi:app", "--port", String(port)], {
    cwd: resolve(root, "backend"),
    env: { ...process.env, ACCOUNTABLE_DB: DB_FILE },
    stdio: "ignore",
    shell: process.platform === "win32",
  });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return child;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error("second backend did not start");
}

test("SC 2: organizations can be added, found, sorted, edited and deleted, and the change stays", async ({ page, request }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Zeta Test Org");
  await page.getByLabel("Industry").fill("Mining");
  await saveDrawer(page);
  await expect(page.getByRole("link", { name: "Zeta Test Org" })).toBeVisible();

  // search
  await page.getByLabel("Search organizations").fill("zeta");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("Search organizations").fill("mining");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("Search organizations").fill("");
  await expect(page.locator("tbody tr")).toHaveCount(13);

  // sort: ascending first, then descending
  const firstRow = () => page.locator("tbody tr").first().getByRole("link").first();
  await page.getByRole("button", { name: /^Name/ }).click();
  await expect(firstRow()).toHaveText("Ardent Education");
  await page.getByRole("button", { name: /^Name/ }).click();
  await expect(firstRow()).toHaveText("Zeta Test Org");

  // edit
  await page.getByRole("button", { name: "Edit Zeta Test Org" }).click();
  await page.getByLabel("Name").fill("Zeta Test Org Two");
  await saveDrawer(page);
  await expect(page.getByRole("link", { name: "Zeta Test Org Two" })).toBeVisible();

  // refresh
  await page.reload();
  await expect(page.getByRole("link", { name: "Zeta Test Org Two" })).toBeVisible();

  // restart: a second backend process reads the same file and sees the change
  const second = await startSecondBackend(8101);
  try {
    const orgs = await (await fetch("http://127.0.0.1:8101/api/organizations")).json();
    expect(orgs.map((o: { name: string }) => o.name)).toContain("Zeta Test Org Two");
  } finally {
    second.kill();
  }

  // delete asks first
  await page.getByRole("button", { name: "Delete Zeta Test Org Two" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Delete Zeta Test Org Two?");
  await expect(dialog).toContainText("0 contacts, 0 deals and 0 activities");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("link", { name: "Zeta Test Org Two" })).toBeVisible();
  await page.getByRole("button", { name: "Delete Zeta Test Org Two" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("link", { name: "Zeta Test Org Two" })).toHaveCount(0);
  expect((await api.get(request, "/organizations")).length).toBe(12);
});

test("SC 2: contacts and deals can be added, found, sorted, edited and deleted, and the change stays", async ({ page, request }) => {
  // contact
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  await page.getByLabel("Name").fill("Zoe Tester");
  await page.getByLabel("Organization").selectOption({ label: "Northwind Logistics" });
  await page.getByLabel("Job title").fill("Buyer");
  await page.getByLabel("Email").fill("zoe@northwind.example");
  await saveDrawer(page);
  await expect(page.getByRole("link", { name: "Zoe Tester" })).toBeVisible();
  await expect(page.locator("tr", { hasText: "Zoe Tester" }).locator("[data-status='lead']")).toBeVisible(); // default status

  await page.getByLabel("Search contacts").fill("zoe@north");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("Search contacts").fill("");
  await page.getByRole("button", { name: /^Name/ }).click();
  await page.getByRole("button", { name: /^Name/ }).click();
  await expect(page.locator("tbody tr").first().getByRole("link").first()).toHaveText("Zoe Tester");

  await page.getByRole("button", { name: "Edit Zoe Tester" }).click();
  await page.getByRole("dialog").getByLabel("Status").selectOption("customer");
  await saveDrawer(page);
  await expect(page.locator("tr", { hasText: "Zoe Tester" }).locator("[data-status='customer']")).toBeVisible();

  // deal
  await openSection(page, "Deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  await page.getByLabel("Name").fill("Zoe Renewal");
  await page.getByLabel("Organization").selectOption({ label: "Northwind Logistics" });
  await page.getByLabel("Main contact").selectOption({ label: "Zoe Tester" });
  await page.getByLabel("Value (USD)").fill("7500");
  await saveDrawer(page);
  const row = page.locator("tr", { hasText: "Zoe Renewal" });
  await expect(row).toContainText("USD 7,500");
  await expect(row).toContainText("10%");
  await page.getByLabel("Search deals").fill("zoe renewal");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("Search deals").fill("");
  await page.getByRole("button", { name: /^Value/ }).click();
  await page.getByRole("button", { name: "Edit Zoe Renewal" }).click();
  await page.getByLabel("Value (USD)").fill("9000");
  await saveDrawer(page);
  await expect(page.locator("tr", { hasText: "Zoe Renewal" })).toContainText("USD 9,000");

  // refresh keeps both
  await page.reload();
  await expect(page.locator("tr", { hasText: "Zoe Renewal" })).toContainText("USD 9,000");
  const deals = await api.get(request, "/deals");
  expect(deals.find((d: any) => d.name === "Zoe Renewal")).toMatchObject({ value: 9000, contact_name: "Zoe Tester" });

  // delete asks first, naming what goes with the record
  await page.getByRole("button", { name: "Delete Zoe Renewal" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("This also deletes 0 activities");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.locator("tr", { hasText: "Zoe Renewal" })).toHaveCount(0);
  await openSection(page, "People");
  await page.getByRole("button", { name: "Delete Zoe Tester" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("No deals have this person");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("link", { name: "Zoe Tester" })).toHaveCount(0);
  expect((await api.get(request, "/contacts")).length).toBe(30);
});

test("SC 2: inline validation stops a bad form and nothing is saved", async ({ page, request }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Name is required.")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  expect((await api.get(request, "/organizations")).length).toBe(12);
});

test("SC 2: the reset command brings back the sample data", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  await page.getByLabel("Name").fill("Gone After Reset");
  await saveDrawer(page);
  await expect(page.getByRole("link", { name: "Gone After Reset" })).toBeVisible();

  execFileSync("npm", ["run", "seed"], {
    cwd: root,
    env: { ...process.env, ACCOUNTABLE_DB: DB_FILE },
    stdio: "pipe",
    shell: process.platform === "win32",
  });
  await page.reload();
  await expect(page.getByRole("link", { name: "Gone After Reset" })).toHaveCount(0);
  await expect(page.locator("tbody tr")).toHaveCount(12);
});
