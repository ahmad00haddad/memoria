// بيئة اختبارات المتصفح: قاعدة التطوير فقط. أي قاعدة ثانية = توقف فوري.
import { parseEnvFile, PROJECTS, fail } from "../../scripts/lib/env-guard.mjs";

// E2E_SLOT=a|b|c: تشغيل متوازٍ من مجلد عمل ثانٍ، بمنفذ وحسابات لحاله
export const SLOT = process.env.E2E_SLOT ?? "";
if (!/^[abc]?$/.test(SLOT)) fail("E2E_SLOT must be a, b or c");
export const PORT = 8099 + " abc".indexOf(SLOT || " ");
export const BASE = `http://localhost:${PORT}`;
/** عناوين ممنوع أي طلب إلها أثناء الاختبار. */
export const FORBIDDEN = [PROJECTS.prod, PROJECTS.legacy, "memoria-production"];

export function devEnv() {
  const e = { ...parseEnvFile(".env.development"), ...parseEnvFile(".dev.vars") };
  const env = {
    SUPABASE_URL: e.SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: e.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: e.SUPABASE_SERVICE_ROLE_KEY,
    VITE_SUPABASE_URL: e.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: e.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_PROJECT_ID: e.VITE_SUPABASE_PROJECT_ID,
    PUBLIC_APP_URL: BASE,
    // لا إيميل ولا تيليجرام ولا واتساب ولا دفع من الاختبارات
    RESEND_API_KEY: "", TELEGRAM_BOT_TOKEN: "", WHATSAPP_API_TOKEN: "", TURNSTILE_SECRET_KEY: "", VAPID_PRIVATE_KEY: "",
  };
  for (const k of ["SUPABASE_URL", "VITE_SUPABASE_URL"]) {
    if (env[k] !== `https://${PROJECTS.dev}.supabase.co`) fail(`${k}: e2e tests run on the dev database only`);
  }
  if (!env.SUPABASE_SERVICE_ROLE_KEY) fail("missing SUPABASE_SERVICE_ROLE_KEY in .dev.vars");
  return env;
}
