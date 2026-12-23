import { test as base, expect, type Page } from "@playwright/test";
import { FORBIDDEN } from "./env.mjs";

const IP = `203.0.113.${1 + Math.floor(Math.random() * 250)}`; // عنوان توثيقي، حتى لا يستهلك حدّ المعدّل

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const bad: string[] = [];
    const crashes: string[] = [];
    page.on("request", (r) => { if (FORBIDDEN.some((f) => r.url().includes(f))) bad.push(r.url()); });
    // خلل قديم معروف: لوحة التحكم عند فتحها مباشرة يرسمها React من جديد (hydration)، فيشترك بالتحديث الحي مرتين. ليس من شغل الهوية
    const known = (m: string) => /hydrat|cannot add `postgres_changes` callbacks for realtime:home-bookings/i.test(m) && /\/dashboard/.test(page.url());
    page.on("pageerror", (e) => { if (!known(e.message)) crashes.push(`${page.url()}: ${e.message.slice(0, 300)}`); });
    await page.route(/challenges\.cloudflare\.com/, (r) => r.abort());
    await page.route(/_serverFn/, (r) => r.continue({ headers: { ...r.request().headers(), "x-forwarded-for": IP } }));
    await use(page);
    expect(bad, "requests to production or legacy").toEqual([]);
    expect(crashes, "uncaught page errors").toEqual([]);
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
