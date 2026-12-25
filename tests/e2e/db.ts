// بيانات الاختبار على قاعدة التطوير: مصوّرة مؤقتة بكلمة مرور عشوائية، تُحذف بكل ما يتبعها.
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { devEnv, SLOT } from "./env.mjs";

const env = devEnv();
export const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) as any;

const STATE = "test-results-state.local"; // *.local خارج git
export const PREFIX = `e2e${SLOT}-`; // «e2e-» لا تطابق «e2ea-»، فلا يحذف تشغيل حسابات تشغيل ثانٍ
export const FIXED = `${PREFIX}look`; // بيانات ثابتة للصور
export type Seed = { runId: string; id: string; username: string; email: string; password: string; lookId: string; lookEmail: string; lookPassword: string; before: Record<string, number> };

const must = async (p: any, what: string) => {
  const r = await p;
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};

const COUNTED = ["profiles", "bookings", "contracts", "reviews", "subscriptions", "pricing_rules", "photographer_private", "messages", "notifications", "booking_events", "rate_limits"];
export async function counts() {
  const out: Record<string, number> = {};
  for (const t of COUNTED) {
    const { count, error } = await db.from(t).select("*", { count: "exact", head: true });
    if (error) throw new Error(`${t}: ${error.message}`);
    out[t] = count ?? 0;
  }
  return out;
}

async function createPhotographer(username: string, name: string, tag: string) {
  const email = `${username}@example.com`;
  const password = randomBytes(18).toString("base64url") + "aA1!";
  const { data, error } = await db.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { role: "photographer", username, display_name: name },
  });
  if (error) throw new Error(`createUser: ${error.message}`);
  const id = data.user.id as string;
  const far = new Date(Date.now() + 365 * 86400_000).toISOString();
  await must(db.from("subscriptions").upsert({ photographer_id: id, status: "active", tier: "pro", trial_ends_at: far, current_period_end: far }, { onConflict: "photographer_id" }), "subscription");
  await must(db.from("photographer_private").upsert({
    user_id: id, whatsapp: "962790000000", phone: "962790000000", cliq_alias: "E2ETEST",
    payment_methods: [{ kind: "cliq", alias: "E2ETEST", holder: "اختبار آلي" }],
  }, { onConflict: "user_id" }), "private");
  await must(db.from("pricing_rules").insert([
    { photographer_id: id, service: "photography", package: "hourly", label: "جلسة اختبار ساعتان", price: 100, hours: 2, description: "باقة اختبار" },
    { photographer_id: id, service: "photography", package: "full_day", label: "يوم اختبار كامل", price: 400, description: "باقة اختبار" },
    { photographer_id: id, service: "photography", package: "addon", label: "ألبوم اختبار", price: 60, description: "إضافة اختبار" },
  ]), "pricing");
  await must(db.from("profiles").update({
    username, display_name: name, city: "عمّان", base_location: "عمّان", tagline: "تصوير أعراس هادئ", bio: "حساب اختبار آلي. يُحذف بعد انتهاء الاختبار.",
    equipment: "كاميرا وعدستان", gender: "female", deposit_percent: 25, min_session_minutes: 60, onboarding_completed_at: new Date().toISOString(),
    avatar_url: `/demo/${tag}-avatar.jpg`, cover_url: `/demo/${tag}-cover.jpg`, portfolio_urls: [1, 2, 3, 4].map((n) => `/demo/${tag}-${n}.jpg`),
  }).eq("id", id), "profile");
  await must(db.from("profiles").update({ is_published: true }).eq("id", id), "publish");
  return { id, email, password };
}

/** يحذف كل ما تركته اختبارات سابقة لنفس المسار (الاسم يبدأ بـ PREFIX والإيميل @example.com معاً). */
export async function cleanup() {
  const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(error.message);
  const users = data.users.filter((u: any) => u.email?.startsWith(PREFIX) && u.email.endsWith("@example.com"));
  for (const u of users) {
    const rows = await must(db.from("bookings").select("id, client_tracking_token").eq("photographer_id", u.id), "bookings");
    for (const b of rows) {
      const dir = `public-tokens/${b.client_tracking_token}`;
      const { data: files } = await db.storage.from("deposit-proofs").list(dir);
      if (files?.length) await must(db.storage.from("deposit-proofs").remove(files.map((f: any) => `${dir}/${f.name}`)), "proofs");
      const photos = `${u.id}/${b.id}/previews`;
      const { data: pics } = await db.storage.from("delivery-photos").list(photos);
      if (pics?.length) await must(db.storage.from("delivery-photos").remove(pics.map((f: any) => `${photos}/${f.name}`)), "delivery photos");
      await must(db.from("email_log").delete().eq("related_booking_id", b.id), "email_log");
    }
    for (const t of ["contracts", "reviews", "messages"]) {
      if (rows.length) await must(db.from(t).delete().in("booking_id", rows.map((b: any) => b.id)), t);
    }
    await must(db.from("bookings").delete().eq("photographer_id", u.id), "delete bookings");
    // سجل الأحداث يُكتب أيضاً لحظة الحذف، فنمسحه بعده. سجل التدقيق audit_logs يبقى كما هو
    if (rows.length) await must(db.from("booking_events").delete().in("booking_id", rows.map((b: any) => b.id)), "booking_events");
    if (rows.length) await must(db.from("rate_limits").delete().in("token", rows.map((b: any) => `tok:${b.client_tracking_token}`)), "rate tok");
    await must(db.from("email_log").delete().eq("related_user_id", u.id), "email_log user");
    await must(db.from("notifications").delete().eq("user_id", u.id), "notifications");
    await must(db.from("subscriptions").delete().eq("photographer_id", u.id), "subscriptions"); // لا تُحذف مع الحساب
    const { error: e } = await db.auth.admin.deleteUser(u.id);
    if (e) throw new Error(`deleteUser: ${e.message}`);
  }
  await must(db.from("rate_limits").delete().like("token", "ip:203.0.113.%"), "rate ip");
  await must(db.from("rate_limits").delete().like("token", `mail:${PREFIX}bride%`), "rate mail");
  return users.length;
}

export async function seed(): Promise<Seed> {
  await cleanup();
  const before = await counts();
  const runId = randomBytes(4).toString("hex");
  const username = `${PREFIX}${runId}`;
  const p = await createPhotographer(username, `اختبار ${runId}`, "noor");
  const look = await createPhotographer(FIXED, "سارة الاختبار", "layla");
  await must(db.from("profiles").update({ created_at: "2026-01-10T09:00:00Z" }).eq("id", look.id), "fixed date");
  const s: Seed = { runId, username, ...p, lookId: look.id, lookEmail: look.email, lookPassword: look.password, before };
  writeFileSync(STATE, JSON.stringify(s));
  return s;
}
export const readSeed = (): Seed => JSON.parse(readFileSync(STATE, "utf8"));
export const dropSeed = () => { if (existsSync(STATE)) rmSync(STATE); };

export async function booking(token: string) {
  return must(db.from("bookings").select("*").eq("client_tracking_token", token).single(), "booking");
}

/** حجز جاهز بمرحلة «بانتظار العربون»، ومعه عقد غير موقّع. */
export async function approvedBooking(photographerId: string, date: string, clientName = "ريم اختبار") {
  const now = new Date().toISOString();
  const b = await must(db.from("bookings").insert({
    photographer_id: photographerId, client_name: clientName, client_email: `${PREFIX}bride-reload@example.com`, client_phone: "+962790000033",
    service: "photography", event_date: date, start_time: "18:00", end_time: "20:00", base_price: 100, total_price: 100, deposit_amount: 25,
    status: "pending_deposit", needs_approval: true, approved_at: now, phone_verified_at: now,
  }).select("id, client_tracking_token").single(), "insert booking");
  const c = await must(db.from("contracts").insert({ booking_id: b.id, photographer_id: photographerId, body: "عقد اختبار", client_name: "ريم اختبار" }).select("sign_token").single(), "insert contract");
  return { id: b.id as string, track: b.client_tracking_token as string, sign: c.sign_token as string };
}

/** مصوّرة ثالثة لاختبار يغيّر الحساب نفسه. تُحذف مع البقية. */
export const newPhotographer = (tag: string) => createPhotographer(`${PREFIX}${readSeed().runId}-${tag}`, "حساب اختبار", "noor");

/** معرض تسليم فيه صورة واحدة. يُحذف مع الحجز، وملفه بـ cleanup. */
export async function deliveryGallery(photographerId: string, bookingId: string) {
  const path = `${photographerId}/${bookingId}/previews/1.jpg`;
  await must(db.storage.from("delivery-photos").upload(path, readFileSync("public/demo/layla-1.jpg"), { contentType: "image/jpeg" }), "photo file");
  const g = await must(db.from("delivery_galleries").insert({ booking_id: bookingId, photographer_id: photographerId, title: "صور الاختبار" }).select("id").single(), "gallery");
  await must(db.from("delivery_photos").insert({ gallery_id: g.id, storage_path: path, position: 0 }), "photo row");
}
