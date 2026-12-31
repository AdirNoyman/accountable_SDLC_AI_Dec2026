import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";
import { API, BASE } from "./ports";

/** Back to the sample data, through the endpoint that only exists when the test servers switch it on. */
export async function resetData(request: APIRequestContext) {
  const r = await request.post(`${API}/dev/reset`);
  expect(r.ok()).toBe(true);
}

export const api = {
  get: async <T = any>(request: APIRequestContext, path: string): Promise<T> => {
    const r = await request.get(`${API}${path}`);
    expect(r.ok(), `${path}: ${r.status()}`).toBe(true);
    return r.json();
  },
  post: async <T = any>(request: APIRequestContext, path: string, data: unknown): Promise<T> => {
    const r = await request.post(`${API}${path}`, { data });
    expect(r.ok(), `${path}: ${await r.text()}`).toBe(true);
    return r.json();
  },
};

/**
 * Every spec gets fresh sample data, and fails on any console error, page error
 * or request to anything but the local app (R-36).
 */
export const test = base.extend<{ watch: void; allowedErrors: RegExp[] }>({
  // A test that provokes an error on purpose lists what the browser may log.
  allowedErrors: [[], { option: true }],
  watch: [
    async ({ page, request, allowedErrors }, use) => {
      await resetData(request);
      const problems: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error" && !allowedErrors.some((re) => re.test(m.text()))) problems.push(`console error: ${m.text()}`);
      });
      page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
      page.on("request", (r) => {
        const url = r.url();
        if (url.startsWith("data:") || url.startsWith("blob:")) return;
        if (!url.startsWith(BASE)) problems.push(`non-local request: ${url}`);
      });
      await use();
      expect(problems, "browser problems").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function openSection(page: Page, label: "Home" | "Orgs" | "People" | "Deals" | "Pipeline") {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label }).click();
}

export const money = (n: number) => `USD ${n.toLocaleString("en-US")}`;

export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function daysFromToday(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Fill the side drawer's form and save. */
export async function saveDrawer(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** Press, move in steps and release: dnd-kit needs real pointer movement. */
export async function dragTo(page: Page, source: import("@playwright/test").Locator, x: number, y: number) {
  const box = (await source.boundingBox())!;
  const sx = box.x + box.width / 2;
  const sy = box.y + 14;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + 8, sy + 8, { steps: 4 });
  await page.mouse.move(x, y, { steps: 20 });
  await page.mouse.up();
}

export const column = (page: Page, stage: string) => page.getByRole("region", { name: `${stage} column` });
export const cardNames = async (page: Page, stage: string) =>
  (await column(page, stage).getByTestId("deal-card").locator(".name").allInnerTexts()).map((t) => t.trim());
