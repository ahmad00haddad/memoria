// ============================================================================
// zbooni.server.ts — فتح دفعة اشتراك على زبوني (خادمي فقط)
// ----------------------------------------------------------------------------
// السعر من الخادم دائماً: resolvePlan للأساسي، وresolveOffer للعرض الفعّال.
// صف الدفعة هو العقد: يُجمَّد فيه السعر والعرض لحظة إنشائه.
// آمن قبل migration العروض: بلا عرض لا يُذكر أي عمود جديد، وفشل جلب
// العروض = «بلا عرض».
// ============================================================================

import { t } from "@/i18n";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { resolvePlan } from "@/lib/plans.server";
import { resolveOffer } from "@/lib/promotions.server";
import type { Period, Tier } from "@/lib/plans";

/** مهلة ضمان سعر العرض لدفعة أُنشئت أثناءه. */
export const PRICE_HOLD_MS = 24 * 3600 * 1000;

// منتج زبوني سعره ثابت، فكل سعر يحتاج منتجاً خاصاً به. الأسعار الحالية من env:
// ZBOONI_BASIC_MONTHLY_URL · ZBOONI_BASIC_YEARLY_URL · ZBOONI_PRO_MONTHLY_URL · ZBOONI_PRO_YEARLY_URL
// سعر المؤسِّسات: ZBOONI_FLEX_URL / ZBOONI_SIGNATURE_URL (لا منتج له في المتجر ما لم يُضبط).
function planUrl(tier: Tier, period: Period, legacy: boolean): string | null {
  if (legacy) {
    return (period === "yearly" ? process.env.ZBOONI_SIGNATURE_URL : process.env.ZBOONI_FLEX_URL) || null;
  }
  return process.env[`ZBOONI_${tier.toUpperCase()}_${period.toUpperCase()}_URL`] || null;
}

function newReference(): string {
  // بدون حروف ملتبسة (0/O, 1/I)
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "MEM-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export async function openZbooniPayment(
  userId: string,
  input: { tier: Tier; period: Period; expected_amount?: number },
  now: number = Date.now(),
) {
  const db = supabaseAdmin as any;
  const plan = await resolvePlan(userId, input.tier, input.period);
  const offer = await resolveOffer(userId, input.tier, input.period, now);
  const amount = offer ? offer.quote.final : plan.jod;

  // المبلغ المعروض للمقارنة فقط: إن تغيّر السعر لا نفتح دفعاً.
  if (input.expected_amount !== undefined && Math.round(input.expected_amount * 1000) !== Math.round(amount * 1000)) {
    throw new Error(t("تغيّر السعر إلى {0} د.أ — حدّثي الصفحة ثم أعيدي المحاولة", [amount]));
  }

  const url = offer ? offer.zbooniUrl : planUrl(plan.tier, plan.period, plan.legacy);
  if (!url) throw new Error(t("الدفع عبر زبوني غير متاح لهذه الباقة حالياً — تواصلي مع الدعم"));

  // إعادة استخدام دفعة مفتوحة لنفس الباقة والسعر والعرض (آخر 24 ساعة).
  let query = db
    .from("subscription_payments")
    .select("id, payment_reference")
    .eq("photographer_id", userId)
    .eq("method", "zbooni")
    .eq("status", "pending")
    .eq("period_months", plan.months)
    .eq("tier", plan.tier)
    .eq("amount", amount)
    .is("payer_confirmed_at", null)
    .gte("created_at", new Date(now - PRICE_HOLD_MS).toISOString());
  if (offer) {
    query = query.eq("promotion_id", offer.quote.promotionId).gt("price_valid_until", new Date(now).toISOString());
  }
  const { data: existing } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();

  let reference: string | null = existing?.payment_reference ?? null;
  let paymentId: string | null = existing?.id ?? null;

  if (!paymentId) {
    const promoColumns = offer
      ? {
          promotion_id: offer.quote.promotionId,
          base_amount: offer.quote.base,
          discount_amount: offer.quote.discount,
          promo_snapshot: offer.snapshot,
          price_valid_until: new Date(now + PRICE_HOLD_MS).toISOString(),
        }
      : {};
    for (let attempt = 0; attempt < 3 && !paymentId; attempt++) {
      reference = newReference();
      const { data: row, error } = await db
        .from("subscription_payments")
        .insert({
          photographer_id: userId,
          amount,
          currency: "JOD",
          period_months: plan.months,
          tier: plan.tier,
          method: "zbooni",
          status: "pending",
          payment_reference: reference,
          notes: `Zbooni · ${plan.name}`,
          ...promoColumns,
        })
        .select("id")
        .single();
      if (error && error.code !== "23505") throw new Error(error.message);
      paymentId = row?.id ?? null;
    }
    if (!paymentId) throw new Error(t("تعذّر إنشاء الدفعة، حاولي مجدداً"));
  }

  return { payment_id: paymentId, reference, url, amount, months: plan.months, name: plan.name };
}
