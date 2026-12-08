// أرقام العروض على قاعدة التطوير: لا تضخيم، والإيراد من المعتمدة فقط. ينظّف ما يُنشئه.
import { afterAll, describe, expect, it } from "vitest";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { recordPromoEvent, type PromoEvent } from "@/lib/promo-events.server";
import { listPromotions, savePromotion, setPromotionState } from "@/lib/promotions.admin.server";

const ACTOR = "11111111-1111-4111-8111-000000000002";
const NAME = "dev-test-stats";
const db = supabaseAdmin as any;
const day = 86400_000;
let id = "";

const event = (patch: Partial<PromoEvent> = {}): PromoEvent => ({
  promotionId: id, type: "view", sessionKey: "session-aaaaaaaaaaaa", tier: "basic", period: "monthly", ...patch,
});
const stats = async () => (await listPromotions()).promotions.find((p) => p.id === id)!.stats;

afterAll(async () => {
  if (!id) return;
  expect((await db.from("subscription_payments").delete().eq("promotion_id", id)).error).toBeNull();
  expect((await db.from("promotions").delete().eq("internal_name", NAME)).error).toBeNull();
});

describe("promotion analytics (dev)", () => {
  it("does not inflate views on repeat, and rejects what is not on offer", async () => {
    id = await savePromotion(ACTOR, {
      id: null, internalName: NAME, titleAr: "أرقام", titleEn: "Stats", descriptionAr: "", descriptionEn: "",
      discountType: "percent", audience: "all", maxUses: null,
      startsAt: new Date(Date.now() - day).toISOString(), endsAt: new Date(Date.now() + day).toISOString(),
      paused: false,
      targets: [{ tier: "basic", period: "monthly", value: 20, zbooniUrl: "https://memoriaa.zbooni.com/products/stats" }],
    });
    expect(await recordPromoEvent(event())).toBe(true);
    expect(await recordPromoEvent(event())).toBe(true);
    expect(await recordPromoEvent(event({ sessionKey: "session-bbbbbbbbbbbb" }))).toBe(true);
    expect(await recordPromoEvent(event({ type: "click" }))).toBe(true);
    expect(await recordPromoEvent(event({ tier: "pro" }))).toBe(false);
    expect(await recordPromoEvent(event({ promotionId: ACTOR }))).toBe(false);
    expect(await stats()).toMatchObject({ views: 2, viewers: 2, clicks: 1, starts: 0, revenue: 0 });
  });

  it("counts only approved payments in revenue and discount", async () => {
    const row = {
      photographer_id: ACTOR, currency: "JOD", period_months: 1, tier: "basic", method: "zbooni",
      promotion_id: id, amount: 12, base_amount: 15, discount_amount: 3,
    };
    const { error } = await db.from("subscription_payments").insert([
      { ...row, status: "pending", payment_reference: "MEM-STAT01" },
      { ...row, status: "approved", payment_reference: "MEM-STAT02" },
      { ...row, status: "rejected", payment_reference: "MEM-STAT03" },
    ]);
    expect(error).toBeNull();
    expect(await stats()).toMatchObject({ starts: 3, subscriptions: 1, revenue: 12, discount: 3 });
  });

  it("matches a direct count, and stops counting a paused offer", async () => {
    const direct = await db
      .from("promotion_events")
      .select("id", { count: "exact", head: true })
      .eq("promotion_id", id)
      .eq("type", "view");
    expect((await stats()).views).toBe(direct.count);
    await setPromotionState(ACTOR, id, "pause");
    expect(await recordPromoEvent(event({ sessionKey: "session-cccccccccccc" }))).toBe(false);
    expect((await stats()).views).toBe(2);
  });
});
