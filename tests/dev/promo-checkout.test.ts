// دفع زبوني مع العروض على قاعدة التطوير. ينظّف كل ما يُنشئه.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { openZbooniPayment } from "@/lib/zbooni.server";

for (const file of [".env.development", ".dev.vars"]) {
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
// حارس: لا يعمل إلا على مشروع التطوير.
if (!process.env.SUPABASE_URL?.includes("ysqpmqulbeawzcatauqq")) throw new Error("dev database only");
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("missing service role key");

const BASE_URL = "https://memoriaa.zbooni.com/products/base";
const PROMO_URL = "https://memoriaa.zbooni.com/products/promo";
process.env.ZBOONI_PRO_YEARLY_URL = BASE_URL;
process.env.ZBOONI_PRO_MONTHLY_URL = BASE_URL;

const USER = "11111111-1111-4111-8111-000000000001";
const ACTOR = "11111111-1111-4111-8111-000000000002";
const db = supabaseAdmin as any;
const created = new Set<string>();
let promoId = "";

const day = 86400_000;
const iso = (offset: number) => new Date(Date.now() + offset).toISOString();
const data = {
  internal_name: "dev-test",
  title_ar: "اختبار",
  discount_type: "price",
  audience: "all",
  max_uses_per_user: 1,
  starts_at: iso(-day),
  ends_at: iso(day),
};
const targets = [{ tier: "pro", period: "yearly", value: 160, price: 160, zbooni_url: PROMO_URL }];

async function save(patch: Record<string, unknown> = {}, tg = targets) {
  const { data: id, error } = await db.rpc("save_promotion", {
    _id: promoId || null, _data: { ...data, ...patch }, _targets: tg, _actor: ACTOR,
  });
  if (error) throw new Error(error.message);
  promoId = id;
}

async function open(period: "monthly" | "yearly" = "yearly", extra: { expected_amount?: number } = {}, now?: number) {
  const r = await openZbooniPayment(USER, { tier: "pro", period, ...extra }, now);
  created.add(r.payment_id);
  return r;
}

async function row(id: string) {
  const { data: r, error } = await db.from("subscription_payments").select("*").eq("id", id).single();
  if (error) throw new Error(error.message);
  return r;
}

// لا نلمس دفعات سابقة للحساب التجريبي.
let before: string[] = [];
beforeAll(async () => {
  const { data: rows, error } = await db.from("subscription_payments").select("id").eq("photographer_id", USER);
  if (error) throw new Error(error.message);
  before = rows.map((r: any) => r.id);
  expect(before).toEqual([]);
});

afterAll(async () => {
  const mine = [...created].filter((id) => !before.includes(id));
  if (mine.length) expect((await db.from("subscription_payments").delete().in("id", mine)).error).toBeNull();
  if (promoId) expect((await db.from("promotions").delete().eq("id", promoId)).error).toBeNull();
  const left = await db.from("promotions").select("id").eq("internal_name", "dev-test");
  expect(left.data).toEqual([]);
  const pays = await db.from("subscription_payments").select("id").eq("photographer_id", USER);
  expect(pays.data).toEqual([]);
});

describe("zbooni checkout with promotions (dev)", () => {
  let basePayment = "";
  let promoPayment = "";

  it("no offer: base price, no promo columns", async () => {
    const r = await open();
    basePayment = r.payment_id;
    expect([r.amount, r.url]).toEqual([200, BASE_URL]);
    expect((await row(r.payment_id)).promotion_id).toBeNull();
  });

  it("scheduled offer is not applied", async () => {
    await save({ starts_at: iso(day / 2) });
    expect((await open()).amount).toBe(200);
  });

  it("active offer: server price, frozen on the row, old base row not reused", async () => {
    await save();
    const r = await open("yearly", { expected_amount: 160 });
    promoPayment = r.payment_id;
    expect(r.payment_id).not.toBe(basePayment);
    expect([r.amount, r.url]).toEqual([160, PROMO_URL]);
    const p = await row(r.payment_id);
    expect([Number(p.amount), Number(p.base_amount), Number(p.discount_amount), p.promotion_id]).toEqual([160, 200, 40, promoId]);
    expect(p.promo_snapshot.titleAr).toBe("اختبار");
    expect(JSON.stringify(p.promo_snapshot)).not.toContain("zbooni");
    expect(Date.parse(p.price_valid_until)).toBeGreaterThan(Date.now() + 23 * 3600_000);
    expect((await open()).payment_id).toBe(promoPayment);
  });

  it("tampered amount is refused and creates nothing", async () => {
    await expect(open("yearly", { expected_amount: 1 })).rejects.toThrow();
    const { data: rows } = await db.from("subscription_payments").select("id").eq("photographer_id", USER);
    expect(rows.length).toBe(created.size);
  });

  it("yearly-only offer leaves monthly at base price", async () => {
    expect((await open("monthly")).amount).toBe(20);
  });

  it("paused and expired offers are not applied", async () => {
    // الإيقاف والاستئناف عبر set_promotion_state؛ save_promotion لا يغيّر الحالة عند التعديل.
    const state = async (action: string) => {
      const { error } = await db.rpc("set_promotion_state", { _id: promoId, _action: action, _actor: ACTOR });
      if (error) throw new Error(error.message);
    };
    await state("pause");
    expect((await open()).amount).toBe(200);
    await state("resume");
    expect((await open("yearly", {}, Date.now() + 2 * day)).amount).toBe(200);
  });

  it("editing or extending does not change an existing payment", async () => {
    const old = await row(promoPayment);
    await save({ title_ar: "جديد", ends_at: iso(9 * day) });
    await expect(save({}, [{ ...targets[0], value: 150, price: 150 }])).rejects.toThrow(/PROMO_LOCKED/);
    expect(await row(promoPayment)).toEqual(old);
  });

  it("usage limit counts a confirmed payment", async () => {
    await db.from("subscription_payments").update({ payer_confirmed_at: iso(0) }).eq("id", promoPayment);
    const r = await open();
    expect(r.amount).toBe(200);
    expect((await row(r.payment_id)).promotion_id).toBeNull();
  });
});
