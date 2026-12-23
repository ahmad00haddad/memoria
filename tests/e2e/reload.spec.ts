// نشر نسخة جديدة لازم ما يمسح نموذجاً مفتوحاً: العروس تبدّل لتطبيق البنك أو تفتح اختيار الصورة، فتختفي الصفحة لحظة.
import { test, expect, open } from "./fixtures";
import { approvedBooking, readSeed } from "./db";
import type { Page } from "@playwright/test";

let links: Awaited<ReturnType<typeof approvedBooking>>;
test.beforeAll(async () => {
  const day = new Date(Date.now() + (200 + Math.floor(Math.random() * 300)) * 86400_000);
  links = await approvedBooking(readSeed().lookId, day.toISOString().slice(0, 10));
});

// service worker محجوب بالاختبار، فتسجيله يفشل كما يفشل بمتصفح لا يدعمه
test.beforeEach(({ page }) => page.addInitScript(() => {
  Object.defineProperty(navigator.serviceWorker, "register", { configurable: true, value: () => Promise.reject(new Error("blocked")) });
}));

/** نسخة جديدة استلمت الصفحة. */
const newVersion = (page: Page) => page.evaluate(() => {
  (window as any).__alive = true;
  navigator.serviceWorker.dispatchEvent(new Event("controllerchange")); // أول تثبيت
  navigator.serviceWorker.dispatchEvent(new Event("controllerchange")); // نسخة جديدة
});
const setVisibility = (page: Page, v: "hidden" | "visible") => page.evaluate((s) => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => s });
  document.dispatchEvent(new Event("visibilitychange"));
}, v);
async function leaveAndReturn(page: Page) {
  await setVisibility(page, "hidden").catch(() => {});
  await page.waitForTimeout(2500);
  await page.waitForLoadState("load");
}
const survived = (page: Page) => page.evaluate(() => (window as any).__alive === true);

test("an untouched page still updates itself in the background", async ({ page }) => {
  await open(page, "/faq");
  await newVersion(page);
  await leaveAndReturn(page);
  expect(await survived(page)).toBe(false);
});

test("deposit form keeps what the bride typed", async ({ page }) => {
  await open(page, `/track/${links.track}`);
  const ref = page.getByPlaceholder(/رقم العملية المرجعي/);
  await ref.fill("REF-777");
  await newVersion(page);
  await leaveAndReturn(page);
  expect(await survived(page)).toBe(true);
  await expect(ref).toHaveValue("REF-777");
});

test("opening the receipt picker is not interrupted", async ({ page }) => {
  await open(page, `/track/${links.track}`);
  await newVersion(page);
  const chooser = page.waitForEvent("filechooser");
  await page.getByText("اختاري صورة الإيصال").click();
  await chooser;
  await leaveAndReturn(page);
  expect(await survived(page)).toBe(true);
});

test("contract signature is kept", async ({ page }) => {
  await open(page, `/contracts/${links.sign}`);
  const sig = page.getByPlaceholder("اكتبي توقيعك هنا");
  await sig.fill("ريم");
  await newVersion(page);
  await leaveAndReturn(page);
  expect(await survived(page)).toBe(true);
  await expect(sig).toHaveValue("ريم");
});

test("after leaving the form page, the update goes through", async ({ page }) => {
  await open(page, "/contact");
  await page.locator("form input, form textarea").first().fill("تجربة");
  await newVersion(page);
  await leaveAndReturn(page);
  expect(await survived(page)).toBe(true);
  await setVisibility(page, "visible");
  await page.locator('footer a[href="/faq"], header a[href="/faq"], a[href="/about"], a[href="/privacy"]').first().click();
  await expect(page).not.toHaveURL(/contact/);
  expect(await survived(page)).toBe(true);
  await leaveAndReturn(page);
  expect(await survived(page)).toBe(false);
});
