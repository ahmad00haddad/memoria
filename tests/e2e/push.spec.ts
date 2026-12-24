// بطاقة إشعارات الهاتف: للهاتف فقط، وخطوات التثبيت على iPhone. الإرسال الحقيقي لا يُفحص هنا.
import { devices } from "@playwright/test";
import { test, expect, open, watch, finish } from "./fixtures";
import { readSeed } from "./db";

const CARD = "إشعارات على هاتفك";

test("the notifications page offers phone alerts on phones only", async ({ browser, page }) => {
  const s = readSeed();
  await open(page, "/login");
  await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await page.locator('input[name="email"]').fill(s.lookEmail);
  await page.locator('input[name="password"]').fill(s.lookPassword);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await page.waitForURL(/\/dashboard/);
  const storageState = await page.context().storageState();

  const phone = async (ua: string, hasPush: boolean) => {
    const ctx = await browser.newContext({ storageState, userAgent: ua, viewport: { width: 390, height: 800 }, serviceWorkers: "block" });
    await ctx.addInitScript((push) => {
      // متصفح الاختبار يرفض الإذن دائماً؛ وSafari خارج التطبيق المثبّت بلا PushManager
      Object.defineProperty(Notification, "permission", { get: () => "default" });
      if (!push) delete (window as any).PushManager;
    }, hasPush);
    const p = await watch(await ctx.newPage());
    await open(p, "/notifications");
    await expect(p.getByRole("heading", { name: "الإشعارات" }).first()).toBeVisible({ timeout: 30_000 });
    return p;
  };

  const android = await phone(devices["Pixel 7"].userAgent, true);
  await expect(android.getByText(CARD)).toBeVisible();
  await expect(android.getByRole("button", { name: "تفعيل", exact: true })).toBeVisible();
  await android.screenshot({ path: "test-results/push-android.png" });
  await finish(android);

  const iphone = await phone(devices["iPhone 14"].userAgent, false);
  await expect(iphone.getByText("إضافة إلى الشاشة الرئيسية")).toBeVisible();
  await expect(iphone.getByRole("button", { name: "تفعيل", exact: true })).toHaveCount(0);
  await iphone.screenshot({ path: "test-results/push-iphone.png" });
  await finish(iphone);

  const computer = await phone(devices["Desktop Edge"].userAgent, true);
  await computer.waitForTimeout(1500);
  await expect(computer.getByText(CARD)).toHaveCount(0);
  await finish(computer);
});
