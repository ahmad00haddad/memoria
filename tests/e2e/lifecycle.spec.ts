// رحلة الحجز كاملة، من البحث حتى التقييم، كما تعملها العروس والمصوّرة. بعد كل خطوة نفحص القاعدة نفسها.
import { test, expect, open, watch, finish } from "./fixtures";
import { booking, db, PREFIX, readSeed } from "./db";
import type { Browser, BrowserContext, Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC", "base64");
const seed = () => readSeed();
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** يوم من الشهر القادم. */
const nextMonth = (day: number) => { const d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth() + 1, day)); };

let state: Awaited<ReturnType<BrowserContext["storageState"]>>;
let main = "";
let cancelled = "";

async function login(page: Page) {
  const s = seed();
  await open(page, "/login");
  const email = page.locator('input[name="email"]');
  if (!(await email.isVisible())) await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await email.fill(s.email);
  await page.locator('input[name="password"]').fill(s.password);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await page.waitForURL(/\/dashboard/);
}

async function book(page: Page, date: string, phone: string, who: string) {
  const s = seed();
  await open(page, `/photographers/${s.username}`);
  const form = page.locator("#book");
  await form.getByRole("button", { name: "اختاري اليوم" }).click();
  await page.getByRole("button", { name: /next month/i }).click();
  await page.locator(`[data-day="${date}"] button`).click();
  await page.keyboard.press("Escape");
  await form.getByRole("radio", { name: /جلسة اختبار ساعتان/ }).click();
  await expect(form.getByLabel("من", { exact: true })).toHaveValue("18:00");
  await expect(form.getByLabel("إلى", { exact: true })).toHaveValue("20:00");
  await form.getByRole("button", { name: "التالي" }).click();

  await form.getByLabel("الموقع / القاعة").fill("قاعة الاختبار");
  await form.getByRole("button", { name: "+", exact: true }).click(); // إضافة 60 د.أ
  await form.getByRole("button", { name: "التالي" }).click();

  // بدون موافقة على الشروط لا يُرسل شيء
  await form.getByLabel("الاسم", { exact: true }).fill(who);
  await form.getByLabel("رقم الجوال (واتساب)").fill(phone);
  await form.getByLabel("الإيميل").fill(`${PREFIX}bride-${s.runId}-${phone.slice(-2)}@example.com`);
  await form.getByRole("button", { name: "إرسال طلب الحجز" }).click();
  await expect(page.getByText("الرجاء الموافقة على سياسة الخصوصية والشروط")).toBeVisible();

  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "إرسال طلب الحجز" }).click();
  await expect(form.getByRole("heading", { name: "تم إرسال طلبك!" })).toBeVisible({ timeout: 30_000 });
  const url = await form.getByText(/\/track\//).first().innerText();
  return url.trim().split("/track/")[1];
}

const photographerPage = async (browser: Browser) => watch(await (await browser.newContext({ storageState: state })).newPage());

async function openBooking(browser: Browser, id: string) {
  const page = await photographerPage(browser);
  await open(page, `/dashboard/bookings/${id}`);
  await expect(page.getByText("سلمى اختبار").first()).toBeVisible({ timeout: 30_000 });
  return page;
}

test("login: wrong password is refused, right one opens the dashboard", async ({ page }) => {
  await open(page, "/login");
  await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await page.locator('input[name="email"]').fill(seed().email);
  await page.locator('input[name="password"]').fill("wrong-password-1");
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await page.waitForTimeout(2500);
  await expect(page).toHaveURL(/\/login/);
  await login(page);
  state = await page.context().storageState();
});

test("search finds the photographer and opens her page", async ({ page }) => {
  const s = seed();
  await open(page, "/search");
  const card = page.locator(`a[href*="/photographers/${s.username}"]`).first();
  await expect(card).toBeVisible({ timeout: 30_000 });
  await card.click();
  await expect(page).toHaveURL(new RegExp(s.username));
  await expect(page.locator("#book")).toBeVisible();
});

test("booking request: server computes the price and waits for approval", async ({ page }) => {
  main = await book(page, nextMonth(15), "0790000011", "سلمى اختبار");
  const b = await booking(main);
  expect(b).toMatchObject({
    photographer_id: seed().id, status: "pending_deposit", needs_approval: true, approved_at: null,
    event_date: nextMonth(15), client_name: "سلمى اختبار", venue_address: "قاعة الاختبار", privacy_level: "no_publish",
  });
  expect([Number(b.total_price), Number(b.deposit_amount), b.start_time, b.end_time]).toEqual([160, 40, "18:00:00", "20:00:00"]);
});

test("a taken day cannot be booked again", async ({ page }) => {
  await open(page, `/photographers/${seed().username}`);
  await page.locator("#book").getByRole("button", { name: "اختاري اليوم" }).click();
  await page.getByRole("button", { name: /next month/i }).click();
  await expect(page.locator(`[data-day="${nextMonth(15)}"] button`)).toBeDisabled();
  await expect(page.locator(`[data-day="${nextMonth(16)}"] button`)).toBeEnabled();
});

test("the deposit step is hidden until the photographer approves", async ({ page }) => {
  await open(page, `/track/${main}`);
  await expect(page.getByText(/بانتظار موافقة/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#deposit-step")).toHaveCount(0);
});

test("approval", async ({ browser }) => {
  const page = await openBooking(browser, (await booking(main)).id);
  await page.getByRole("button", { name: "موافقة", exact: true }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "موافقة", exact: true }).click();
  await expect.poll(async () => (await booking(main)).approved_at, { timeout: 30_000 }).not.toBeNull();
  await finish(page);
});

test("deposit upload: blocked without terms, then stored", async ({ page }) => {
  await open(page, `/track/${main}`);
  const step = page.locator("#deposit-step");
  await expect(step).toBeVisible({ timeout: 30_000 });
  await expect(step.getByText("E2ETEST").first()).toBeVisible();
  const send = step.getByRole("button", { name: "تم إرسال العربون" });
  await expect(send).toBeDisabled();
  await step.getByRole("checkbox").check();
  await send.click();
  await expect(page.getByText(/ارفعي صورة إيصال التحويل/)).toBeVisible();
  await step.locator('input[type="file"]').setInputFiles({ name: "receipt.png", mimeType: "image/png", buffer: PNG });
  await step.getByPlaceholder(/رقم العملية المرجعي/).fill("REF-12345");
  await step.getByPlaceholder(/اسم صاحب الحساب/).fill("سلمى اختبار");
  await send.click();
  await expect.poll(async () => (await booking(main)).deposit_sent_at, { timeout: 30_000 }).not.toBeNull();
  const b = await booking(main);
  expect(b.status).toBe("pending_deposit"); // الإيصال وحده لا يثبّت الحجز
  expect(b.deposit_proof_url).toContain(`public-tokens/${main}/`);
  const { data: files } = await db.storage.from("deposit-proofs").list(`public-tokens/${main}`);
  expect(files).toHaveLength(1);
});

test("photographer confirms the deposit and the contract is created", async ({ browser }) => {
  const { id } = await booking(main);
  const page = await openBooking(browser, id);
  await expect(page.getByRole("img", { name: "إثبات تحويل العربون" })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "تأكيد العربون" }).first().click();
  await expect.poll(async () => (await booking(main)).status, { timeout: 30_000 }).toBe("confirmed");
  await expect.poll(async () => (await db.from("contracts").select("status").eq("booking_id", id)).data, { timeout: 30_000 }).toHaveLength(1);
  await finish(page);
});

test("contract signing: refused without consent, then signed and locked", async ({ page }) => {
  const { id } = await booking(main);
  const get = async () => (await db.from("contracts").select("*").eq("booking_id", id).single()).data;
  const c = await get();
  await open(page, `/contracts/${c.sign_token}`);
  await expect(page.locator("article")).toContainText("سلمى اختبار", { timeout: 30_000 });
  await page.getByPlaceholder("اكتبي توقيعك هنا").fill("سلمى");
  await page.getByRole("button", { name: "توقيع العقد" }).click();
  await expect(page.getByText("أكّدي الموافقة على البنود")).toBeVisible();
  expect((await get()).status).not.toBe("signed");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "توقيع العقد" }).click();
  await expect(page.getByText("تم التوقيع")).toBeVisible({ timeout: 30_000 });
  const s = await get();
  expect([s.status, s.client_signature, !!s.signed_body_sha256, s.body === c.body]).toEqual(["signed", "سلمى", true, true]);
});

test("cancellation before the deposit frees the day", async ({ page, browser }) => {
  cancelled = await book(page, nextMonth(20), "0790000022", "هبة اختبار");
  await open(page, `/track/${cancelled}`);
  await page.getByRole("button", { name: "إلغاء الطلب" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("اكتبي سبب الإلغاء هنا…").fill("اختبار الإلغاء");
  await dialog.getByRole("button", { name: "تأكيد الإلغاء" }).click();
  await expect.poll(async () => (await booking(cancelled)).status, { timeout: 30_000 }).toBe("cancelled");
  // متصفح جديد: جهاز العروس نفسه يعرض شاشة «تم إرسال طلبك» المحفوظة
  const other = await watch(await (await browser.newContext()).newPage());
  await open(other, `/photographers/${seed().username}`);
  await other.locator("#book").getByRole("button", { name: "اختاري اليوم" }).click();
  await other.getByRole("button", { name: /next month/i }).click();
  await expect(other.locator(`[data-day="${nextMonth(20)}"] button`)).toBeEnabled();
  await finish(other);
});

test("delivery: stages in order, refused before the wedding day, link reaches the bride", async ({ browser, page }) => {
  test.setTimeout(180_000);
  const { id } = await booking(main);
  const p = await openBooking(browser, id);
  await p.getByRole("tab", { name: /الإنتاج/ }).click();
  await p.locator("#delivery-link").fill("https://example.com/e2e-photos");
  await p.locator("#delivery-link").locator("xpath=..").getByRole("button").click();
  await expect.poll(async () => (await booking(main)).delivery_link, { timeout: 30_000 }).toBe("https://example.com/e2e-photos");
  await expect(p.getByText("حُفظ الرابط، ويظهر للعميلة في صفحة متابعة حجزها")).toBeVisible();
  await expect(p.getByText("سُلّمت الصور")).toHaveCount(0); // حُفظ الرابط فقط، والتسليم خطوة لاحقة
  await p.waitForLoadState("networkidle");
  // نفس أسماء المراحل التي تراها المصوّرة
  for (const [label, stage] of [["يوم التصوير", "shooting"], ["اختيار الصور", "selecting"], ["قيد التحرير", "editing"], ["جاهز للتسليم", "ready"]]) {
    await p.getByRole("button", { name: `انقلي إلى «${label}»` }).click();
    await expect.poll(async () => (await booking(main)).production_stage, { timeout: 30_000 }).toBe(stage);
    await p.waitForLoadState("networkidle");
  }
  const deliver = async () => {
    await p.getByRole("button", { name: /انقلي إلى «تم التسليم/ }).click();
    await p.getByRole("alertdialog").getByRole("button", { name: "سلّمي الصور" }).click();
  };
  await deliver();
  await expect(p.getByText("لا يمكن التسليم قبل يوم التصوير.")).toBeVisible({ timeout: 30_000 });
  expect((await booking(main)).delivered_at).toBeNull();
  // جاء يوم العرس
  const today = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
  expect((await db.from("bookings").update({ event_date: today }).eq("client_tracking_token", main)).error).toBeNull();
  await p.waitForTimeout(1500);
  await deliver();
  await expect.poll(async () => (await booking(main)).status, { timeout: 30_000 }).toBe("completed");
  await finish(p);
  await open(page, `/track/${main}`);
  await expect(page.locator('a[href="https://example.com/e2e-photos"]').first()).toBeVisible({ timeout: 30_000 });
});

test("bride confirms receipt, then reviews", async ({ page }) => {
  await open(page, `/track/${main}`);
  await page.getByRole("button", { name: "تأكيد استلام الصور" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "تأكيد" }).click();
  await expect.poll(async () => (await booking(main)).client_received_at, { timeout: 30_000 }).not.toBeNull();

  await open(page, `/review/${main}`);
  await page.getByRole("button", { name: "5 نجوم" }).click();
  await page.getByPlaceholder("كلمة عن تجربتك (اختياري)").fill("تجربة اختبار ممتازة");
  await page.getByRole("button", { name: "إرسال التقييم" }).click();
  await expect(page.getByText("شكراً لكِ")).toBeVisible({ timeout: 30_000 });
  const { data } = await db.from("reviews").select("rating, comment, photographer_id").eq("booking_id", (await booking(main)).id);
  expect(data).toEqual([{ rating: 5, comment: "تجربة اختبار ممتازة", photographer_id: seed().id }]);
});
