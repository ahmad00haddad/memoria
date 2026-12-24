// لوحة المفاتيح في النوافذ: التركيز يدخل، وTab لا يخرج، وEscape يغلق إلا أثناء الإرسال، ثم يرجع التركيز للزر.
import { test, expect, open, watch, finish } from "./fixtures";
import { approvedBooking, db, readSeed } from "./db";
import type { Browser, BrowserContext, Locator, Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

let state: Awaited<ReturnType<BrowserContext["storageState"]>>;
let track = "";
let request = ""; // طلب ينتظر الموافقة

test.beforeAll(async ({ browser }) => {
  const { lookId, lookEmail, lookPassword } = readSeed();
  track = (await approvedBooking(lookId, "2029-04-10")).track;
  request = (await approvedBooking(lookId, "2029-04-11")).id;
  expect((await db.from("bookings").update({ approved_at: null }).eq("id", request)).error).toBeNull();
  const page = await watch(await (await browser.newContext()).newPage());
  await open(page, "/login");
  await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await page.locator('input[name="email"]').fill(lookEmail);
  await page.locator('input[name="password"]').fill(lookPassword);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await page.waitForURL(/\/dashboard/);
  state = await page.context().storageState();
  await finish(page);
});

const inside = (box: Locator) => box.evaluate((n) => n.contains(document.activeElement));
const photographer = async (browser: Browser, width = 1280) =>
  watch(await (await browser.newContext({ storageState: state, viewport: { width, height: 844 } })).newPage());

async function openWithKeyboard(page: Page, opener: Locator, box: Locator) {
  await expect(opener).toBeVisible({ timeout: 30_000 });
  // قبل أن تكتمل الصفحة يستبدل React الزر المرسوم من الخادم، فتضيع الضغطة الأولى
  await expect(async () => {
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(box).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 30_000 });
  await expect.poll(() => inside(box), { message: "focus moves in" }).toBe(true);
}

async function holdsFocus(page: Page, opener: Locator, box: Locator) {
  await openWithKeyboard(page, opener, box);
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(key);
      expect(await inside(box), `${key} ${i + 1} stays in the dialog`).toBe(true);
    }
  }
  await box.locator("button, input, textarea").first().focus();
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(opener, "focus returns").toBeFocused();
}

/** يوقف كل طلبات الخادم حتى نقرّر: لا شيء يصل للقاعدة. */
async function holdRequests(page: Page) {
  let release = () => {};
  const released = new Promise<void>((r) => { release = r; });
  await page.route(/_serverFn/, async (r) => { await released; await r.abort().catch(() => {}); });
  return async () => { release(); await page.waitForTimeout(300); await page.unroute(/_serverFn/).catch(() => {}); };
}

test("bride: cancel and report", async ({ page }) => {
  await open(page, `/track/${track}`);
  const cancel = page.getByRole("button", { name: "إلغاء الطلب" });
  const dialog = page.getByRole("dialog", { name: "إلغاء طلب الحجز" });
  await holdsFocus(page, cancel, dialog);
  await holdsFocus(page, page.getByRole("button", { name: "إبلاغ عن إساءة" }), page.getByRole("dialog", { name: "إبلاغ عن إساءة" }));
});

test("bride: Escape does not close the cancel dialog while it is being sent", async ({ page }) => {
  await open(page, `/track/${track}`);
  const cancel = page.getByRole("button", { name: "إلغاء الطلب" });
  const dialog = page.getByRole("dialog", { name: "إلغاء طلب الحجز" });
  await openWithKeyboard(page, cancel, dialog);
  const drop = await holdRequests(page);
  await dialog.getByRole("button", { name: "تأكيد الإلغاء" }).click();
  await expect(dialog.getByRole("button", { name: "جاري الإلغاء…" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await expect(dialog).toBeVisible();
  await drop();
  await expect(dialog.getByRole("button", { name: "تأكيد الإلغاء" })).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(cancel).toBeFocused();
  const { data } = await db.from("bookings").select("status").eq("client_tracking_token", track).single();
  expect(data.status).toBe("pending_deposit");
});

test("photographer: booking dialogs", async ({ browser }) => {
  const page = await photographer(browser);
  await open(page, `/dashboard/bookings/${request}`);
  await holdsFocus(page, page.getByRole("button", { name: "رسالة واتساب" }), page.getByRole("dialog", { name: "إرسال رسالة واتساب" }));
  await holdsFocus(page, page.getByRole("button", { name: "رفض", exact: true }), page.getByRole("dialog", { name: /رفض طلب/ }));
  const approve = page.getByRole("button", { name: "موافقة", exact: true });
  const dialog = page.getByRole("alertdialog");
  await holdsFocus(page, approve, dialog);

  // الزر يتعطّل أثناء الإرسال، ثم يعود إليه التركيز
  await openWithKeyboard(page, approve, dialog);
  const drop = await holdRequests(page);
  await dialog.getByRole("button", { name: "موافقة", exact: true }).press("Enter");
  await expect(dialog).toBeHidden();
  await page.waitForTimeout(400);
  await drop();
  await expect(approve).toBeFocused();
  const { data } = await db.from("bookings").select("approved_at").eq("id", request).single();
  expect(data.approved_at).toBeNull();
  await finish(page);
});

test("photographer: a dialog opened from the menu returns to the menu button", async ({ browser }) => {
  const page = await photographer(browser);
  await open(page, `/dashboard/bookings/${request}`);
  const more = page.getByRole("button", { name: "إجراءات أخرى" });
  await expect(more).toBeVisible({ timeout: 30_000 });
  await more.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "إلغاء الحجز" }).press("Enter");
  const dialog = page.getByRole("dialog", { name: /إلغاء حجز/ });
  await expect.poll(() => inside(dialog)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(more).toBeFocused();
  await finish(page);
});

test("photographer: manual booking and quick actions", async ({ browser }) => {
  const page = await photographer(browser, 390);
  await open(page, "/dashboard/bookings");
  await holdsFocus(page, page.getByRole("button", { name: "حجز يدوي" }), page.getByRole("dialog", { name: "حجز يدوي" }));
  const plus = page.getByRole("button", { name: "إجراء سريع" });
  const quick = page.getByRole("dialog", { name: "إجراءات سريعة" });
  await holdsFocus(page, plus, quick);
  // نافذة تفتح نافذة: الرجوع لزر «+»
  for (const [action, name] of [[/حجز جديد/, "حجز يدوي"], [/حجب يوم/, "حجب يوم"]] as const) {
    await openWithKeyboard(page, plus, quick);
    await quick.getByRole("button", { name: action }).press("Enter");
    const next = page.getByRole("dialog", { name });
    await expect(next).toBeVisible();
    await expect.poll(() => inside(next)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(next).toBeHidden();
    await expect(plus).toBeFocused();
  }
  await finish(page);
});

test("photographer: live preview on the phone", async ({ browser }) => {
  const page = await photographer(browser, 390);
  await open(page, "/dashboard/settings");
  const opener = page.getByRole("button", { name: "معاينة", exact: true });
  const box = page.getByRole("dialog", { name: "معاينة حيّة" });
  await openWithKeyboard(page, opener, box);
  const frame = page.frameLocator('[role="dialog"] iframe');
  await expect(frame.locator("#book")).toBeAttached({ timeout: 30_000 });
  // آخر عنصر في الصفحة المعروضة ثم Tab: يرجع لزر الإغلاق
  const last = frame.locator("footer a[href]").last();
  await last.focus();
  for (let i = 0; i < 12 && !(await box.getByRole("button", { name: "إغلاق" }).evaluate((n) => n === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
    expect(await inside(box)).toBe(true);
  }
  await expect(box.getByRole("button", { name: "إغلاق" })).toBeFocused();
  await last.focus();
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(opener).toBeFocused();
  await finish(page);
});

test("search filters on the phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/search");
  await holdsFocus(page, page.getByRole("button", { name: "الفلاتر", exact: true }), page.locator("[data-vaul-drawer]"));
});
