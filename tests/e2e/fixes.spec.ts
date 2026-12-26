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

  test("the bookings list is never marked stale for nothing and keeps one live subscription", async ({ page }) => {
    await approvedBooking(readSeed().lookId, far(), "قائمة ثابتة");
    const joined = new Set<string>(); // اشتراكات القائمة المفتوحة على الخادم
    page.on("websocket", (ws) => ws.on("framesent", ({ payload }) => {
      const topic = /realtime:bookings-list-[\w-]+/.exec(String(payload))?.[0];
      if (!topic) return;
      if (String(payload).includes("phx_join")) joined.add(topic);
      if (String(payload).includes("phx_leave")) joined.delete(topic);
    }));
    const calm = async () => {
      await page.waitForTimeout(4000); // الاشتراك يبدأ بعد وصول القائمة
      await expect(page.getByText("قائمة ثابتة").first()).toBeVisible();
      await expect(page.getByText("بيانات غير محدّثة", { exact: false })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "إعادة المحاولة" })).toHaveCount(0);
      expect([...joined]).toHaveLength(1);
    };
    await open(page, "/dashboard");
    await page.locator('a[href^="/dashboard/bookings"]').filter({ visible: true }).first().click();
    await page.waitForURL(/dashboard\/bookings/);
    await calm();
    // خروج ورجوع سريع أكثر من مرة، والقائمة ما زالت تُحمَّل
    await page.route(/rest\/v1\/bookings/, async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue().catch(() => {}); });
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.history.back());
      await page.waitForTimeout(400);
      await page.evaluate(() => window.history.forward());
      await page.waitForTimeout(400);
    }
    await expect(page).toHaveURL(/dashboard\/bookings/);
    await calm();
  });

  test("an incomplete package says when its changes are saved", async ({ page }) => {
    const hint = page.getByText("تُحفظ التعديلات بعد اختيار «من يصوّر»");
    const label = async () => must(await db.from("pricing_rules").select("label").eq("photographer_id", readSeed().lookId).eq("package", "hourly").single()).data.label;
    await open(page, "/dashboard/pricing");
    const card = page.getByRole("button", { name: /جلسة اختبار ساعتان/ });
    await expect(card).toContainText("ناقصة", { timeout: 30_000 });
    await expect(card).toContainText("تُحفظ التعديلات بعد اختيار «من يصوّر»");
    await card.click();
    await page.getByPlaceholder("مثال: باقة 4 ساعات").fill("جلسة معدّلة");
    await expect(page.locator("label", { hasText: "من يصوّر فعلياً؟" }).getByText("تُحفظ التعديلات بعد اختيار «من يصوّر»")).toBeVisible();
    await page.waitForTimeout(4000);
    expect(await label()).toBe("جلسة اختبار ساعتان"); // قاعدة الحفظ كما هي
    await page.locator("label", { hasText: "من يصوّر فعلياً؟" }).locator("select").first().selectOption("me");
    await expect.poll(label, { timeout: 20_000 }).toBe("جلسة معدّلة");
    await expect(page.locator("label", { hasText: "من يصوّر فعلياً؟" }).getByText("تُحفظ التعديلات")).toHaveCount(0);
    await expect(hint).toHaveCount(1); // الباقة الثانية ما زالت ناقصة
  });

  test("cancelled bookings are not listed as upcoming", async ({ page }) => {
    const id = readSeed().lookId;
    const live = await approvedBooking(id, far());
    const gone = await approvedBooking(id, far());
    must(await db.from("bookings").update({ client_name: "قائمة اختبار" }).eq("id", live.id));
    must(await db.from("bookings").update({ client_name: "ملغاة اختبار", status: "cancelled" }).eq("id", gone.id));
    await open(page, "/dashboard/calendar");
    const list = page.getByRole("heading", { name: "الحجوزات القادمة" }).locator("xpath=following-sibling::div[1]");
    await expect(list.getByText("قائمة اختبار")).toBeVisible({ timeout: 30_000 });
    await expect(list.getByText("ملغاة اختبار")).toHaveCount(0);
  });

  test("saving a delivery link tells a bride who has an account, with a link that opens", async ({ page }) => {
    const { id: bride, lookId } = readSeed(); // حساب التشغيل الثاني يلعب دور العروس صاحبة الحساب
    const b = await approvedBooking(lookId, far());
    must(await db.from("bookings").update({ status: "confirmed", client_user_id: bride }).eq("id", b.id));
    await open(page, `/dashboard/bookings/${b.id}`);
    await page.getByRole("tab", { name: /الإنتاج/ }).click();
    await page.locator("#delivery-link").fill("https://example.com/e2e-photos");
    await page.locator("#delivery-link").locator("xpath=..").getByRole("button").click();
    const got = async () => must(await db.from("notifications").select("title").eq("user_id", bride).eq("link", `/track/${b.track}`)).data.map((n: any) => n.title);
    await expect.poll(got, { timeout: 20_000 }).toContain("صورك جاهزة للتحميل");
  });

  test.describe("on a phone", () => {
    test.use({ viewport: PHONE });

    test("manual booking: date on its own row, both times readable", async ({ page }) => {
      await open(page, "/dashboard");
      await page.getByRole("button", { name: "إجراء سريع" }).click();
      await page.getByRole("button", { name: /حجز جديد/ }).click();
      const [date, from, to] = [page.locator('form input[type="date"]'), page.locator('form input[type="time"]').first(), page.locator('form input[type="time"]').last()];
      await expect(date).toBeVisible({ timeout: 30_000 });
      const [d, f, t] = [(await date.boundingBox())!, (await from.boundingBox())!, (await to.boundingBox())!];
      expect(f.y).toBeGreaterThanOrEqual(d.y + d.height);
      expect(t.y).toBe(f.y);
      for (const b of [f, t]) expect(b.width).toBeGreaterThan(125);
    });

    for (const lang of ["ar", "en"]) test(`packages: nothing sticks out of the card or the page (${lang})`, async ({ page }) => {
      await open(page, `/dashboard/pricing?lang=${lang}`);
      await page.locator("#pricing-list button").nth(1).click();
      const del = page.getByRole("button", { name: lang === "ar" ? "حذف الباقة" : /delete package/i });
      await expect(del).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(600);
      const r = await del.evaluate((el) => {
        const b = el.getBoundingClientRect(), c = el.closest(".group")!.getBoundingClientRect();
        return { inside: b.left >= c.left && b.right <= c.right, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      expect(r).toEqual({ inside: true, sideways: 0 });
    });
  });
});

test("search reads q, minPrice and maxPrice from the address", async ({ page }) => {
  const card = page.locator(`a[href*="/photographers/${FIXED}"]`).first();
  await open(page, `/search?q=${FIXED}&minPrice=50&maxPrice=150`);
  await expect(page.getByLabel("كلمات مفتاحية للبحث")).toHaveValue(FIXED);
  await expect(page.getByLabel("الحد الأدنى للسعر").first()).toHaveValue("50");
  await expect(page.getByLabel("الحد الأعلى للسعر").first()).toHaveValue("150");
  await expect(card).toBeVisible({ timeout: 30_000 });
  await open(page, `/search?q=${FIXED}&minPrice=101`); // أرخص باقة أساسية 100
  await expect(card).toHaveCount(0, { timeout: 30_000 });
  await open(page, `/search?q=${FIXED}&minPrice=-5&maxPrice=1e3x`);
  await expect(page.getByLabel("كلمات مفتاحية للبحث")).toHaveValue(FIXED);
  await expect(page.getByLabel("الحد الأدنى للسعر").first()).toHaveValue("");
  await expect(page.getByLabel("الحد الأعلى للسعر").first()).toHaveValue("");
  await expect(card).toBeVisible({ timeout: 30_000 });
});

test.describe("bride gallery", () => {
  let b: Awaited<ReturnType<typeof approvedBooking>>;
  const pay = (page: Page) => page.getByRole("button", { name: /أكملي الدفع النهائي/ });
  test.beforeEach(async () => {
    b = await approvedBooking(readSeed().lookId, far());
    const now = new Date().toISOString();
    must(await db.from("bookings").update({ status: "confirmed", deposit_sent_at: now, deposit_confirmed_at: now }).eq("id", b.id));
    await deliveryGallery(readSeed().lookId, b.id);
  });
  const photo = (page: Page) => page.getByRole("heading", { name: "صور الاختبار" }).locator("xpath=..").locator(".grid > div").first();

  test("no pay button while the remaining amount is not shown", async ({ page }) => {
    await open(page, `/track/${b.track}`);
    await expect(photo(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("#balance-step")).toHaveCount(0);
    await expect(pay(page)).toHaveCount(0);
  });

  test("the pay button leads to the remaining amount", async ({ page }) => {
    must(await db.from("bookings").update({ production_stage: "editing" }).eq("id", b.id));
    await open(page, `/track/${b.track}`);
    await pay(page).first().click();
    await expect(page.locator("#balance-step")).toBeInViewport({ timeout: 10_000 });
    await expect(page.locator("#balance-step")).toContainText("باقي المبلغ: 75");
  });

  test("on a phone the pay button is clear of the tab bar", async ({ page }) => {
    await page.setViewportSize(PHONE);
    must(await db.from("bookings").update({ production_stage: "editing" }).eq("id", b.id));
    await open(page, `/track/${b.track}`);
    const sticky = pay(page).last(), bar = page.locator("nav.vt-bottom-nav > *");
    await expect(sticky).toBeVisible({ timeout: 30_000 });
    await expect(bar).toBeInViewport();
    const [s, n] = [(await sticky.boundingBox())!, (await bar.boundingBox())!];
    expect(s.y + s.height).toBeLessThanOrEqual(n.y);
    await sticky.click();
    await expect(page.locator("#balance-step")).toBeInViewport({ timeout: 10_000 });
  });

  test("the photo viewer closes by button and by Escape, and focus returns", async ({ page }) => {
    await open(page, `/track/${b.track}`);
    const close = page.getByRole("button", { name: "إغلاق", exact: true });
    for (const how of ["button", "Escape"]) {
      await photo(page).click();
      await expect(close).toBeFocused();
      if (how === "button") await close.click(); else await page.keyboard.press("Escape");
      await expect(close).toHaveCount(0);
      await expect(photo(page)).toBeFocused();
    }
  });

  test("the confirmation code box follows the page direction", async ({ page }) => {
    await open(page, `/track/${b.track}?lang=en`);
    await page.getByRole("button", { name: /cancel/i }).first().click();
    const box = page.getByRole("dialog").getByPlaceholder("______").locator("xpath=ancestor::div[@dir][1]");
    await expect(box).toHaveAttribute("dir", "ltr");
  });
});

test("the rating word is translated", async ({ page }) => {
  const b = await approvedBooking(readSeed().lookId, far());
  must(await db.from("bookings").update({ status: "confirmed" }).eq("id", b.id));
  must(await db.from("bookings").update({ status: "completed" }).eq("id", b.id));
  await open(page, `/review/${b.track}?lang=en`);
  const word = page.locator("div.h-5.text-gold");
  await expect(word).toContainText("Exceptional", { timeout: 30_000 });
  for (const n of [1, 2, 3, 4, 5]) {
    await page.locator("button:has(svg.lucide-star)").nth(n - 1).click();
    await page.waitForTimeout(300);
    expect(await word.innerText()).not.toMatch(/[\u0600-\u06FF]/);
  }
});

test("home page in English by address has no hydration mismatch", async ({ page }) => {
  await open(page, "/?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.waitForTimeout(1500);
});

test("onboarding: Enter on a refund option chooses it", async ({ page }) => {
  const p = await newPhotographer("enter");
  await login(page, p.email, p.password);
  must(await db.from("profiles").update({ onboarding_completed_at: null, onboarding_step: 3 }).eq("id", p.id));
  await open(page, "/onboarding");
  const full = page.locator("[role=radio]", { hasText: "يُرجَع كاملاً" });
  await expect(full).toHaveAttribute("aria-checked", "false", { timeout: 30_000 });
  await page.getByPlaceholder("مثلاً: البنك العربي").fill("بنك الاختبار"); // الخطوة مكتملة، فلا شيء يمنع الانتقال
  await full.focus();
  await page.keyboard.press("Enter");
  await expect(full).toHaveAttribute("aria-checked", "true");
  await page.waitForTimeout(800);
  await expect(full).toBeVisible();
  // من حقل الكتابة: Enter ما زال ينقل للخطوة التالية
  await page.getByPlaceholder("+9627XXXXXXXX").press("Enter");
  await expect(full).toHaveCount(0);
});

test("the reason a login failed is not hidden behind the bottom bar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/login");
  await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await page.locator('input[name="email"]').fill(readSeed().lookEmail);
  await page.locator('input[name="password"]').fill("wrong-password-1");
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  const why = page.getByRole("alert").filter({ hasText: "غير صحيحة" });
  await expect(why).toBeVisible();
  await expect.poll(() => why.evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); })).toBe(true);
});
