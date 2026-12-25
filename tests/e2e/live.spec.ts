// التحديث الحي: يظهر بدون تحديث الصفحة، ولا يصل أحداً غير صاحبه.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { test, expect, open } from "./fixtures";
import { approvedBooking, db, readSeed } from "./db";
import { devEnv } from "./env.mjs";

const env = devEnv();
const far = () => new Date(Date.now() + (600 + Math.floor(Math.random() * 2000)) * 86400_000).toISOString().slice(0, 10);
const ok = <T extends { error: any }>(r: T) => { expect(r.error).toBeNull(); return r; };

/** زائر أو حساب يستمع لكل الجداول بلا أي فلتر، كما قد يفعل متطفّل. */
async function listener(email?: string, password?: string) {
  const c: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  if (email) ok(await c.auth.signInWithPassword({ email, password: password! }));
  const got: { table: string; type: string; id?: string }[] = [];
  let ready = 0;
  for (const table of ["bookings", "messages", "notifications"]) {
    c.channel(`spy-${table}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, (p: any) => got.push({ table, type: p.eventType, id: p.new?.id ?? p.old?.id }))
      .on("system" as any, {} as any, (p: any) => { if (p.status === "ok") ready++; })
      .subscribe();
  }
  await expect.poll(() => ready, { timeout: 20_000 }).toBe(3);
  return { got, close: () => c.removeAllChannels() };
}

test("live rows reach their owner only", async () => {
  const s = readSeed();
  const [owner, other, visitor] = await Promise.all([listener(s.lookEmail, s.lookPassword), listener(s.email, s.password), listener()]);
  const b = await approvedBooking(s.lookId, far(), "خصوصية");
  const m = ok(await db.from("messages").insert({ booking_id: b.id, sender_id: null, sender_name: "خصوصية", body: "رسالة" }).select("id").single()).data;
  const n = ok(await db.from("notifications").insert({ user_id: s.lookId, title: "خصوصية", body: "إشعار" }).select("id").single()).data;
  ok(await db.from("bookings").update({ client_notes: "تعديل" }).eq("id", b.id));
  const has = (table: string, type: string, id: string) => owner.got.some((x) => x.table === table && x.type === type && x.id === id);
  await expect.poll(() => [has("bookings", "INSERT", b.id), has("messages", "INSERT", m.id), has("notifications", "INSERT", n.id), has("bookings", "UPDATE", b.id)], { timeout: 20_000 })
    .toEqual([true, true, true, true]);
  ok(await db.from("messages").delete().eq("id", m.id));
  ok(await db.from("notifications").delete().eq("id", n.id));
  await new Promise((r) => setTimeout(r, 5000));
  const mine = new Set([b.id, m.id, n.id]);
  expect(other.got.filter((x) => mine.has(x.id!))).toEqual([]);
  expect(visitor.got).toEqual([]);
  expect([...owner.got, ...other.got].filter((x) => x.type === "DELETE")).toEqual([]); // الحذف لا يُبث لأحد
  await Promise.all([owner.close(), other.close(), visitor.close()]);
});

test("a new request, its status and a chat message appear without a refresh", async ({ page }) => {
  const s = readSeed();
  await open(page, "/login");
  await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
  await page.locator('input[name="email"]').fill(s.lookEmail);
  await page.locator('input[name="password"]').fill(s.lookPassword);
  await page.getByRole("button", { name: "دخول", exact: true }).click();
  await page.waitForURL(/\/dashboard/);
  // تنقّل داخلي أولاً: الرأس يُركّب من جديد مع كل صفحة ويجب أن يبقى اشتراكه حياً
  await page.locator('a[href^="/dashboard/bookings"]').filter({ visible: true }).first().click();
  await page.waitForURL(/dashboard\/bookings/);
  await page.waitForTimeout(6000);

  const b = await approvedBooking(s.lookId, far(), "طلب حيّ");
  await expect(page.getByText("طلب حيّ").first()).toBeVisible({ timeout: 20_000 });

  // رقم غير مؤكد: لا يظهر، ثم يظهر عند التأكيد
  const spam = ok(await db.from("bookings").insert({
    photographer_id: s.lookId, client_name: "لم تؤكّد", client_email: "e2e-live@example.com", client_phone: "+962790000044", service: "photography",
    event_date: far(), start_time: "18:00", end_time: "20:00", base_price: 100, total_price: 100, deposit_amount: 25, status: "pending_deposit", needs_approval: true,
  }).select("id").single()).data;
  await page.waitForTimeout(4000);
  await expect(page.getByText("لم تؤكّد")).toHaveCount(0);
  ok(await db.from("bookings").update({ phone_verified_at: new Date().toISOString() }).eq("id", spam.id));
  await expect(page.getByText("لم تؤكّد").first()).toBeVisible({ timeout: 20_000 });

  ok(await db.from("bookings").update({ deleted_at: new Date().toISOString() }).eq("id", spam.id));
  await expect(page.getByText("لم تؤكّد")).toHaveCount(0, { timeout: 20_000 });

  await page.locator(`a[href*="${b.id}"]`).filter({ visible: true }).first().click();
  await page.waitForURL(new RegExp(b.id));
  await page.getByRole("tab", { name: /المحادثة/ }).or(page.getByRole("button", { name: /المحادثة/ })).first().click();
  await page.waitForTimeout(6000);
  const m = ok(await db.from("messages").insert({ booking_id: b.id, sender_id: null, sender_name: "طلب حيّ", body: "وصلت بدون تحديث" }).select("id").single()).data;
  await expect(page.getByText("وصلت بدون تحديث").first()).toBeVisible({ timeout: 20_000 });
  // المحادثة مفتوحة: الرسالة تُعلَّم مقروءة
  await expect.poll(async () => (await db.from("messages").select("read_at").eq("id", m.id).single()).data.read_at, { timeout: 15_000 }).not.toBeNull();
});
