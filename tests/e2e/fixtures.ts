import { test as base, expect, type Page } from "@playwright/test";
import { FORBIDDEN } from "./env.mjs";

const IP = `203.0.113.${1 + Math.floor(Math.random() * 250)}`; // عنوان توثيقي، حتى لا يستهلك حدّ المعدّل

const checks = new WeakMap<Page, () => void>();

/** يراقب الصفحة: ممنوع أي طلب للإنتاج، وممنوع خطأ غير متوقع. كل صفحة بالاختبارات لازم تمر من هون. */
export async function watch(page: Page) {
  const bad: string[] = [];
  const crashes: string[] = [];
  page.on("request", (r) => { if (FORBIDDEN.some((f) => r.url().includes(f))) bad.push(r.url()); });
  // خلل قديم معروف (مُثبت على الكود قبل أي تعديل): عند فتح اللوحة مباشرة يختلف هيكل التحميل بين الخادم والمتصفح،
  // فيرسمها React من جديد ويشترك بالتحديث الحي مرتين. أي hydration ثاني، حتى داخل اللوحة، يفشّل الاختبار
  const known = (m: string) => !process.env.E2E_ALL_ERRORS && new URL(page.url()).pathname.startsWith("/dashboard")
    && ((/^Hydration failed/.test(m) && m.includes("ui/loading.tsx") && m.includes("app-shell")) || m.includes("callbacks for realtime:home-bookings"));
  page.on("pageerror", (e) => { if (!known(e.message)) crashes.push(`${page.url()}: ${e.message.slice(0, 300)}`); });
  await page.route(/challenges\.cloudflare\.com/, (r) => r.abort());
  await page.route(/_serverFn/, (r) => r.continue({ headers: { ...r.request().headers(), "x-forwarded-for": IP } }));
  checks.set(page, () => {
    expect(bad, "requests to production or legacy").toEqual([]);
    expect(crashes, "uncaught page errors").toEqual([]);
  });
  return page;
}

/** لصفحة فتحناها بمتصفح منفصل: نفحص ثم نغلق. */
export async function finish(page: Page) {
  checks.get(page)!();
  await page.context().close();
}

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    await watch(page);
    await use(page);
    checks.get(page)!();
  },
});
export { expect };

/** يفتح الصفحة وينتظر حتى تصير تفاعلية (React ربط نفسه بالعناصر). */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => {
    const el = document.querySelector("button, a, input");
    // __memoriaChunkReload يُعرَّف في نفس دفعة مستمعات __root، فوجوده يعني أنها كلها شغّالة
    return !!(window as any).__memoriaChunkReload && !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  });
}
