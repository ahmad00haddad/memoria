// ============================================================================
// plans.ts — أسعار وحدود باقات الاشتراك (مصدر واحد للخادم والواجهة)
// ----------------------------------------------------------------------------
// باقة واحدة (tier = "pro"): 20 شهري / 200 سنوي، وكل الميزات فيها.
// مجانية حتى أول عربون مؤكّد عبر المنصّة أو FREE_DAYS يوماً، أيهما أسبق، ثم
// GRACE_DAYS أيام للدفع (end_free_period_on_first_deposit في قاعدة البيانات).
// "basic" لم تعد تُباع: تبقى للدفعات القديمة، ولحدود من انتهى اشتراكها.
// المشتركات قبل الأسعار الجديدة (legacy_price_until) يدفعن 7 / 70 حتى نهاية السنة.
// ============================================================================

export type Tier = "basic" | "pro";
export type Period = "monthly" | "yearly";

export const TIERS: Tier[] = ["pro"];
export const FREE_DAYS = 90;
export const GRACE_DAYS = 7;
export const PERIOD_MONTHS: Record<Period, number> = { monthly: 1, yearly: 12 };

export const PRICES: Record<Tier, Record<Period, number>> = {
  basic: { monthly: 15, yearly: 180 },
  pro: { monthly: 20, yearly: 200 },
};

// سعر المؤسِّسات: Pro بالسعر القديم لسنة
export const LEGACY_PRICES: Record<Period, number> = { monthly: 7, yearly: 70 };

export const TIER_NAME: Record<Tier, string> = { basic: "Basic", pro: "Pro" };

export const BASIC_LIMITS = { packages: 3, photos: 20 };
export const PRO_PHOTOS = 60;

export function isLegacy(legacyUntil: string | null | undefined, now: number = Date.now()): boolean {
  return !!legacyUntil && new Date(legacyUntil).getTime() > now;
}

/** السعر الفعلي لهذه المصوّرة. السعر القديم لـPro فقط. */
export function priceFor(tier: Tier, period: Period, legacyUntil?: string | null, now?: number): number {
  if (tier === "pro" && isLegacy(legacyUntil, now)) return LEGACY_PRICES[period];
  return PRICES[tier][period];
}

export function isPlanInput(d: any): d is { tier: Tier; period: Period } {
  return !!d && d.tier === "pro" && (d.period === "monthly" || d.period === "yearly");
}
