// إدارة العروض على قاعدة التطوير. ينظّف كل ما يُنشئه.
import { afterAll, describe, expect, it } from "vitest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { listPromotions, savePromotion, setPromotionState, type PromoInput } from "@/lib/promotions.admin.server";

const ACTOR = "11111111-1111-4111-8111-000000000002";
const NAME = "dev-test-admin";
const URL_A = "https://memoriaa.zbooni.com/products/promo";
process.env.ZBOONI_PRO_YEARLY_URL = "https://memoriaa.zbooni.com/products/base";
const db = supabaseAdmin as any;
const day = 86400_000;

const input: PromoInput = {
  id: null,
  internalName: NAME,
  titleAr: "اختبار الإدارة",
  titleEn: "Admin test",
  descriptionAr: "وصف",
  descriptionEn: "desc",
  discountType: "percent",
  audience: "all",
  maxUses: 1,
  startsAt: new Date(Date.now() - day).toISOString(),
  endsAt: new Date(Date.now() + day).toISOString(),
  paused: false,
  targets: [{ tier: "basic", period: "monthly", value: 20, zbooniUrl: URL_A }],
};
let id = "";
let payment = "";

const mine = async () => (await listPromotions()).promotions.find((p) => p.id === id)!;

afterAll(async () => {
  if (payment) expect((await db.from("subscription_payments").delete().eq("id", payment)).error).toBeNull();
  expect((await db.from("promotions").delete().eq("internal_name", NAME)).error).toBeNull();
});

describe("promotion admin (dev)", () => {
  it("rejects a price that is not below base, and a foreign store link", async () => {
    await expect(
      savePromotion(ACTOR, { ...input, discountType: "price", targets: [{ ...input.targets[0], value: 15 }] }),
    ).rejects.toThrow();
    await expect(
      savePromotion(ACTOR, { ...input, targets: [{ ...input.targets[0], zbooniUrl: "https://other.zbooni.com/products/x" }] }),
    ).rejects.toThrow();
  });

  it("computes the price on the server, ignoring a client-sent price", async () => {
    id = await savePromotion(ACTOR, { ...input, targets: [{ ...input.targets[0], price: 1 } as any] });
    const p = await mine();
    expect([p.targets[0].price, p.used, p.internalName]).toEqual([12, false, NAME]);
  });

  it("refuses to archive a running offer; pause then resume works", async () => {
    await expect(setPromotionState(ACTOR, id, "archive")).rejects.toThrow();
    await setPromotionState(ACTOR, id, "pause");
    expect((await mine()).pausedAt).not.toBeNull();
    await setPromotionState(ACTOR, id, "resume");
    expect((await mine()).pausedAt).toBeNull();
  });

  it("locks prices once used, while extending keeps every other field", async () => {
    const { data, error } = await db
      .from("subscription_payments")
      .insert({ photographer_id: ACTOR, amount: 12, method: "zbooni", status: "rejected", period_months: 1, tier: "basic", promotion_id: id })
      .select("id")
      .single();
    expect(error).toBeNull();
    payment = data.id;
    await expect(
      savePromotion(ACTOR, { ...input, id, targets: [{ ...input.targets[0], value: 30 }] }),
    ).rejects.toThrow();
    const endsAt = new Date(Date.now() + 5 * day).toISOString();
    await savePromotion(ACTOR, { ...input, id, endsAt });
    const p = await mine();
    expect(p.used).toBe(true);
    expect([Date.parse(p.endsAt), p.titleEn, p.descriptionAr, p.targets[0].price]).toEqual([Date.parse(endsAt), "Admin test", "وصف", 12]);
  });
});
