// تسجيل مشاهدة/نقرة عرض (خادمي فقط). لا يُحتسب إلا عرض فعّال الآن وعلى باقة يشملها.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { promoStatus, targetFor } from "@/lib/promotions";
import { loadPromotions } from "@/lib/promotions.server";
import type { Period, Tier } from "@/lib/plans";

export type PromoEvent = {
  promotionId: string;
  type: "view" | "click";
  sessionKey: string;
  tier: Tier;
  period: Period;
};

export function isPromoEvent(d: any): d is PromoEvent {
  return (
    /^[0-9a-f-]{36}$/i.test(d?.promotionId ?? "") &&
    (d.type === "view" || d.type === "click") &&
    /^[A-Za-z0-9-]{16,64}$/.test(d.sessionKey ?? "") &&
    (d.tier === "basic" || d.tier === "pro") &&
    (d.period === "monthly" || d.period === "yearly")
  );
}

/** true = العرض صالح للتسجيل (التكرار في اليوم نفسه لا يُضاف). */
export async function recordPromoEvent(e: PromoEvent, now: number = Date.now()): Promise<boolean> {
  const promo = (await loadPromotions(now)).find((p) => p.id === e.promotionId);
  if (!promo || promoStatus(promo, now) !== "active" || !targetFor(promo, e.tier, e.period)) return false;
  // day تحسبه القاعدة بتوقيت عمّان.
  const { error } = await (supabaseAdmin as any)
    .from("promotion_events")
    .insert({ promotion_id: e.promotionId, type: e.type, session_key: e.sessionKey, tier: e.tier, period: e.period });
  if (error && error.code !== "23505") {
    console.error("[promotions] event insert failed:", error.message);
    return false;
  }
  return true;
}
