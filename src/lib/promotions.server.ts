// ============================================================================
// promotions.server.ts — تحميل العروض وحساب عرض المصوّرة (خادمي فقط)
// ----------------------------------------------------------------------------
// أي فشل في القراءة = «بلا عرض» (السعر الأساسي). الحساب نفسه في promotions.ts.
// ============================================================================

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { computeQuote, offerViews, promoSnapshot, targetFor, type Promotion, type PromoUser } from "@/lib/promotions";
import type { Period, Tier } from "@/lib/plans";

/** صف promotions مع promotion_targets إلى النوع المستخدم في الحساب. */
export function mapPromotionRow(r: any): Promotion {
  return {
    id: r.id,
    createdAt: r.created_at,
    titleAr: r.title_ar,
    titleEn: r.title_en,
    descriptionAr: r.description_ar,
    descriptionEn: r.description_en,
    discountType: r.discount_type,
    audience: r.audience,
    maxUsesPerUser: r.max_uses_per_user,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    pausedAt: r.paused_at,
    archivedAt: r.archived_at,
    targets: (r.promotion_targets ?? []).map((x: any) => ({
      tier: x.tier,
      period: x.period,
      value: Number(x.value),
      price: Number(x.price),
      zbooniUrl: x.zbooni_url,
    })),
  };
}

/** العروض غير المؤرشفة التي لم تنتهِ بعد. */
export async function loadPromotions(now: number): Promise<Promotion[]> {
  const { data, error } = await (supabaseAdmin as any)
    .from("promotions")
    .select("*, promotion_targets(*)")
    .is("archived_at", null)
    .gt("ends_at", new Date(now).toISOString());
  if (error) {
    console.error("[promotions] load failed:", error.message);
    return [];
  }
  return (data ?? []).map(mapPromotionRow);
}

/** سجلّ المصوّرة اللازم للأهلية، أو null إن تعذّرت قراءته. */
export async function loadPromoUser(userId: string): Promise<PromoUser | null> {
  const db = supabaseAdmin as any;
  const [sub, pays] = await Promise.all([
    db.from("subscriptions").select("legacy_price_until").eq("photographer_id", userId).maybeSingle(),
    db.from("subscription_payments").select("status, payer_confirmed_at, promotion_id").eq("photographer_id", userId),
  ]);
  if (sub.error || pays.error) {
    console.error("[promotions] user load failed:", sub.error?.message || pays.error?.message);
    return null;
  }
  const usedByPromo: Record<string, number> = {};
  let approvedCount = 0;
  for (const p of pays.data ?? []) {
    if (p.status === "approved") approvedCount++;
    // يُحتسب الاستخدام: المعتمدة، والمعلّقة التي أكّدت صاحبتها الدفع.
    if (p.promotion_id && (p.status === "approved" || (p.status === "pending" && p.payer_confirmed_at))) {
      usedByPromo[p.promotion_id] = (usedByPromo[p.promotion_id] ?? 0) + 1;
    }
  }
  return { legacyUntil: sub.data?.legacy_price_until ?? null, approvedCount, usedByPromo };
}

/** العرض المطبَّق على هذا الشراء الآن، أو null. رابط الدفع يبقى على الخادم حتى هذه اللحظة. */
export async function resolveOffer(userId: string, tier: Tier, period: Period, now: number = Date.now()) {
  const promos = await loadPromotions(now);
  if (!promos.length) return null;
  const user = await loadPromoUser(userId);
  if (!user) return null;
  const quote = computeQuote({ tier, period, promos, user, now });
  const promo = promos.find((p) => p.id === quote.promotionId);
  if (!promo) return null;
  return { quote, zbooniUrl: targetFor(promo, tier, period)!.zbooniUrl, snapshot: promoSnapshot(promo) };
}

/** العروض الظاهرة لزائرة (userId = null) أو لمصوّرة بعينها. */
export async function offersFor(userId: string | null, now: number = Date.now()) {
  const promos = await loadPromotions(now);
  const user = userId && promos.length ? await loadPromoUser(userId) : null;
  // تعذّر قراءة سجلّ المصوّرة = لا عرض، كما عند بدء الدفع.
  const offers = userId && !user ? [] : offerViews(promos, user, now);
  return { serverNow: new Date(now).toISOString(), offers };
}
