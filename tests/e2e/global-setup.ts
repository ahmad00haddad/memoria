import { seed } from "./db";
import { BASE } from "./env.mjs";

// نثبت أن الخادم يقرأ قاعدة التطوير قبل أي كتابة من الواجهة:
// مصوّرة باسم عشوائي أنشأناها هناك الآن لازم تظهر بالصفحة.
export default async function () {
  const s = await seed();
  const res = await fetch(`${BASE}/photographers/${s.username}`);
  const html = await res.text();
  if (!res.ok || !html.includes(`اختبار ${s.runId}`)) throw new Error(`local server is not reading the dev database (HTTP ${res.status})`);
}
