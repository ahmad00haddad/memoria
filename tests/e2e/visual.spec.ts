// 1) صور «قبل» للصفحات الرئيسية ومعها قياس التباين.
// 2) صفحات المصوّرات بكل الثيمات: الألوان والخطوط والمقاسات بقيمها الدقيقة، ومعها صورة للشكل العام
//    (الصورة وحدها لا تكفي: تساهلها مع فروق الرسم يمرّر تغيير لون خفيف).
// تسجيل المرجع:  E2E_BASELINE=1 npx playwright test --project=visual
// المقارنة:      npx playwright test --project=visual
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { test, expect, open } from "./fixtures";
import { approvedBooking, db, FIXED, readSeed } from "./db";
import { weakText, worse, type Weak } from "./contrast";
import type { Page } from "@playwright/test";

const RECORD = process.env.E2E_BASELINE === "1";
const FILE = "tests/e2e/contrast-baseline.json";
const DIR = `tests/e2e/shots/${RECORD ? "before" : "now"}`; // خارج git؛ يُعاد توليدها من نسخة المرجع
const base: Record<string, Weak> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
const NOW = new Date("2026-12-23T09:00:00Z");

let links: Awaited<ReturnType<typeof approvedBooking>>;
test.beforeAll(async () => {
  mkdirSync(DIR, { recursive: true });
  const { data } = await db.from("bookings").select("id, client_tracking_token, contracts(sign_token)").eq("photographer_id", readSeed().lookId).limit(1);
  const b = data?.[0];
  links = b ? { id: b.id, track: b.client_tracking_token, sign: b.contracts[0]?.sign_token ?? b.contracts.sign_token } : await approvedBooking(readSeed().lookId, "2027-06-15");
});
test.use({ contextOptions: { reducedMotion: "reduce" } });

async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    window.scrollTo(0, 0);
    await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
  });
  await page.waitForTimeout(900);
}

const PAGES: [string, () => string][] = [
  ["home", () => "/"], ["search", () => "/search"], ["photographer", () => `/photographers/${FIXED}`],
  ["for-photographers", () => "/for-photographers"], ["pricing", () => "/pricing"], ["join", () => "/photographers/join"],
  ["login", () => "/login"], ["contact", () => "/contact"], ["faq", () => "/faq"],
  ["track", () => `/track/${links.track}`], ["contract", () => `/contracts/${links.sign}`],
  ["dashboard", () => "/dashboard"], ["booking", () => `/dashboard/bookings/${links.id}`],
];

for (const [device, viewport] of [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]] as const) {
  test.describe(device, () => {
    test.use({ viewport });
    test(`main pages (${device})`, async ({ page }) => {
      test.setTimeout(600_000);
      const s = readSeed();
      await open(page, "/login");
      await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
      await page.locator('input[name="email"]').fill(s.lookEmail);
      await page.locator('input[name="password"]').fill(s.lookPassword);
      await page.getByRole("button", { name: "دخول", exact: true }).click();
      await page.waitForURL(/\/dashboard/);
      const session = await page.context().storageState();
      const problems: string[] = [];
      for (const [name, url] of PAGES) {
        // الصفحات العامة تُصوَّر كزائرة
        if (name === "home") await page.evaluate(() => localStorage.clear());
        if (name === "dashboard") await page.evaluate((o) => o.forEach((x) => localStorage.setItem(x.name, x.value)), session.origins[0]?.localStorage ?? []);
        await open(page, url());
        await settle(page);
        if (name === "dashboard" || name === "booking") await expect(page).toHaveURL(new RegExp(url()));
        await page.screenshot({ path: `${DIR}/${name}-${device}.jpg`, type: "jpeg", quality: 80, fullPage: true, animations: "disabled" });
        for (const mode of ["light", "dark"] as const) {
          if (mode === "dark") { if (name === "photographer") continue; await page.evaluate(() => document.documentElement.classList.add("dark")); await page.waitForTimeout(600); await page.screenshot({ path: `${DIR}/${name}-${device}-dark.jpg`, type: "jpeg", quality: 80, fullPage: true, animations: "disabled" }); }
          const key = `${name}-${device}-${mode}`;
          const weak = await weakText(page);
          if (RECORD) base[key] = weak; else problems.push(...worse(base[key] ?? {}, weak).map((w) => `${key}: ${w}`));
        }
      }
      if (RECORD) writeFileSync(FILE, JSON.stringify(base, null, 1) + "\n");
      expect(problems).toEqual([]);
    });
  });
}

/** كل عنصر ظاهر خارج الهيدر والفوتر: لونه وخطه ومقاسه كما حسبها المتصفح. */
const styles = (page: Page) => page.evaluate(() => {
  const props = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "borderTopWidth", "borderRadius", "boxShadow", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "fill", "stroke"] as const;
  return [...document.body.querySelectorAll("*")].filter((e) => !e.closest("header, footer, script, style, [data-sonner-toaster]")).flatMap((e) => {
    // مقاس التخطيط لا مقاس الشاشة: الحركات (transform) لا تؤثر عليه
    const w = (e as HTMLElement).offsetWidth ?? Math.round(e.getBoundingClientRect().width), h = (e as HTMLElement).offsetHeight ?? Math.round(e.getBoundingClientRect().height);
    const s = getComputedStyle(e) as any;
    if (!w || !h || s.position === "fixed") return []; // شريط التقدّم مع التمرير
    const text = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join(" ").slice(0, 24);
    return [`${e.tagName.toLowerCase()} «${text}» ${w}x${h} | ${props.map((p) => `${p}:${s[p]}`).join("; ")}`];
  });
});

const THEMES = ["ivory", "petra", "rose", "olive", "mineral", "film", "henna", "velvet", "navy", "ink"];
const FONTS = ["classic", "couture", "gallery", "calligraphy", "editorial", "soft"];
for (const [i, theme] of THEMES.entries()) {
  test(`photographer theme ${theme}`, async ({ page }) => {
    const { error } = await db.from("profiles").update({ page_settings: { theme, font: FONTS[i % 6], hero_tone: i % 2 ? "light" : "deep", radius: ["soft", "sharp", "round"][i % 3] } }).eq("id", readSeed().lookId);
    expect(error).toBeNull();
    await page.clock.setFixedTime(NOW);
    for (const [lang, width] of [["ar", 1280], ["en", 1280], ["ar", 390]] as const) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, `/photographers/${FIXED}?lang=${lang}`);
      await expect(page.locator("#book")).toBeVisible();
      await settle(page);
      // أول زيارة: التمرير قد يسبق جاهزية الصفحة، فتبقى صور المعرض مخفية. نرجع لها كما تفعل الزائرة
      const hidden = () => page.evaluate(() => [...document.querySelectorAll("section .cursor-zoom-in, section a.group.relative.block")].filter((e) => getComputedStyle(e).opacity !== "1" && !e.getAnimations().length).length); // ساعة الفحص موقوفة: الحركة تبدأ ولا تتقدم، واللقطة تُنهيها
      if (await hidden()) {
        console.log(`${theme} ${lang} ${width}: gallery scrolled past before the page was ready, scrolling again`);
        await settle(page);
        await expect.poll(hidden).toBe(0);
      }
      const file = `tests/e2e/shots/themes/${theme}-${lang}-${width}.json`;
      const now = await styles(page);
      expect(now.length).toBeGreaterThan(100);
      if (RECORD) { mkdirSync("tests/e2e/shots/themes", { recursive: true }); writeFileSync(file, JSON.stringify(now, null, 1)); }
      else {
        const was: string[] = JSON.parse(readFileSync(file, "utf8"));
        const diff = now.map((v, k) => [was[k], v]).filter(([a, b]) => a !== b).slice(0, 3);
        expect(diff, `${theme} ${lang} ${width}: elements that changed`).toEqual([]);
        expect(now.length).toBe(was.length);
      }
      // الهيدر والفوتر فيهم اسم الموقع ويتغيّران عن قصد
      await expect(page).toHaveScreenshot(`${theme}-${lang}-${width}.png`, { fullPage: true, animations: "disabled", mask: [page.locator("header"), page.locator("footer")], maxDiffPixels: 0, timeout: 20_000 });
    }
  });
}
