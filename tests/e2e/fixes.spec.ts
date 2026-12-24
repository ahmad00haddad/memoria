// أخطاء قديمة أُصلحت: كل اختبار هنا كان يفشل قبل إصلاحه.
import { test, expect, open } from "./fixtures";
import { approvedBooking, db, deliveryGallery, FIXED, newPhotographer, readSeed } from "./db";
import type { Browser, BrowserContext, Page } from "@playwright/test";

const PHONE = { width: 360, height: 740 };
const far = () => new Date(Date.now() + (600 + Math.floor(Math.random() * 2000)) * 86400_000).toISOString().slice(0, 10);
const must = <T extends { error: any }>(r: T) => { expect(r.error).toBeNull(); return r; };

async function login(page: Page, email: string, password: string) {
  await open(page, "/login");
  await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await page.waitForURL(/\/dashboard/);
  // العلامة التي تجعل الفتح المباشر لاحقاً يرسم اللوحة فوراً
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith("memoria-onb-done:")));
}

test.describe("dashboard", () => {
  let state: Awaited<ReturnType<BrowserContext["storageState"]>>;
  test.beforeAll(async ({ browser }: { browser: Browser }) => {
    const ctx = await browser.newContext({ serviceWorkers: "block" });
    const s = readSeed();
    const page = await ctx.newPage();
    await login(page, s.lookEmail, s.lookPassword);
    state = await ctx.storageState();
    await ctx.close();
  });
  test.beforeEach(async ({ context }) => {
    await context.addInitScript((items) => items.forEach((x) => localStorage.setItem(x.name, x.value)), state.origins[0].localStorage);
  });

  test("opening the dashboard directly has no hydration mismatch and one live subscription", async ({ page }) => {
    await open(page, "/dashboard");
    await expect(page.locator('[data-tour="share"]').first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2000); // الاشتراك الحي يبدأ بعد قراءة الجلسة؛ الأخطاء تفحصها fixtures
  });

});

test("home page in English by address has no hydration mismatch", async ({ page }) => {
  await open(page, "/?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.waitForTimeout(1500);
});
