// ============================================================================
// promotions.ts — منطق العروض الترويجية (دوال صافية، الوقت يُمرَّر دائماً)
// ----------------------------------------------------------------------------
// المصدر الوحيد لحساب سعر العرض: صفحة الأسعار وصفحة الاشتراك وبدء الدفع.
// الأسعار الأساسية تبقى في plans.ts. السعر الملزم لكل هدف هو target.price
// (= سعر منتج زبوني)؛ نوع الخصم وقيمته للحاسبة ونص الشارة فقط.
// قد يُحمَّل في المتصفح: لا أسرار ولا تبعيات.
// التصميم: docs/superpowers/specs/2026-12-08-promotions-system-design.md
// ============================================================================

import { priceFor, type Period, type Tier } from "./plans";

export type DiscountType = "percent" | "fixed" | "price";
export type Audience = "all" | "new" | "existing";
export type PromoStatus = "scheduled" | "active" | "expired" | "paused" | "archived";

export type PromoTarget = { tier: Tier; period: Period; value: number; price: number; zbooniUrl: string };

export type Promotion = {
  id: string;
  createdAt: string;
  titleAr: string;
  titleEn: string | null;
  descriptionAr?: string;
  descriptionEn?: string | null;
  discountType: DiscountType;
  audience: Audience;
  /** null = بلا حد */
  maxUsesPerUser: number | null;
  startsAt: string;
  endsAt: string;
  pausedAt: string | null;
  archivedAt: string | null;
  targets: PromoTarget[];
};

export type PromoUser = {
  legacyUntil: string | null;
  /** عدد دفعات الاشتراك المعتمدة. صفر = «جديدة» (تشمل من في التجربة). */
  approvedCount: number;
  /** لكل عرض: المعتمدة + المعلّقة التي أكّدت دفعها. */
  usedByPromo: Record<string, number>;
};

/** آمن للإرسال إلى المتصفح: لا اسم داخلي ولا رابط دفع. */
export type PromoQuote = {
  tier: Tier;
  period: Period;
  base: number;
  final: number;
  discount: number;
  promotionId: string | null;
  endsAt: string | null;
};

// الدينار بثلاث منازل: نحسب بالفلس لتجنّب كسور الفاصلة العائمة.
const toFils = (jod: number) => Math.round(jod * 1000);
const fromFils = (fils: number) => fils / 1000;

/** حاسبة نموذج الإدارة: سعر الهدف من نوع الخصم وقيمته، أو null إن كانت القيمة غير منطقية. */
export function targetPrice(base: number, type: DiscountType, value: number): number | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  const b = toFils(base);
  let fils: number;
  if (type === "percent") {
    if (value < 1 || value > 99) return null;
    fils = Math.round((b * (100 - value)) / 100);
  } else if (type === "fixed") {
    fils = b - toFils(value);
  } else {
    fils = toFils(value);
  }
  return fils > 0 && fils < b ? fromFils(fils) : null;
}

/** البداية مشمولة، النهاية غير مشمولة. */
export function promoStatus(p: Promotion, now: number): PromoStatus {
  if (p.archivedAt) return "archived";
  if (now >= Date.parse(p.endsAt)) return "expired";
  if (p.pausedAt) return "paused";
  if (now < Date.parse(p.startsAt)) return "scheduled";
  return "active";
}

export function targetFor(p: Promotion, tier: Tier, period: Period): PromoTarget | undefined {
  return p.targets.find((t) => t.tier === tier && t.period === period);
}

// user = null: زائرة غير مسجّلة (ترى عروض «الكل» و«الجديدات»).
function eligible(p: Promotion, user: PromoUser | null): boolean {
  if (!user) return p.audience !== "existing";
  if (p.audience === "new" && user.approvedCount > 0) return false;
  if (p.audience === "existing" && user.approvedCount === 0) return false;
  return p.maxUsesPerUser === null || (user.usedByPromo[p.id] ?? 0) < p.maxUsesPerUser;
}

/**
 * السعر لهذه المصوّرة الآن. العرض لا يُجمع مع سعر المؤسِّسات: تدفع الأقل،
 * وعند التساوي لا يُربط عرض. هدف بلا رابط زبوني لا يُعرض لأنه لا يمكن تحصيله.
 */
export function computeQuote(input: {
  tier: Tier;
  period: Period;
  promos: Promotion[];
  user: PromoUser | null;
  now: number;
}): PromoQuote {
  const { tier, period, promos, user, now } = input;
  const base = priceFor(tier, period, user?.legacyUntil, now);

  let best: { p: Promotion; price: number } | null = null;
  for (const p of promos) {
    if (promoStatus(p, now) !== "active" || !eligible(p, user)) continue;
    const t = targetFor(p, tier, period);
    if (!t?.zbooniUrl || !(t.price > 0 && t.price < base)) continue;
    const wins =
      !best ||
      t.price < best.price ||
      (t.price === best.price && Date.parse(p.createdAt) < Date.parse(best.p.createdAt));
    if (wins) best = { p, price: t.price };
  }

  const final = best ? best.price : base;
  return {
    tier,
    period,
    base,
    final,
    discount: fromFils(toFils(base) - toFils(final)),
    promotionId: best?.p.id ?? null,
    endsAt: best?.p.endsAt ?? null,
  };
}

/** يُخزَّن في صف الدفعة (تقرأه صاحبته) ويُعرض للمستخدم: حقول عامة فقط. */
export function promoSnapshot(p: Promotion) {
  return { id: p.id, titleAr: p.titleAr, titleEn: p.titleEn, discountType: p.discountType, endsAt: p.endsAt };
}

/** تعارض: عرضان غير موقوفين ولا مؤرشفين، لهما هدف مشترك وفترتان متقاطعتان. */
export function promoOverlaps(a: Promotion, b: Promotion): boolean {
  if (a.id === b.id || a.pausedAt || b.pausedAt || a.archivedAt || b.archivedAt) return false;
  if (Date.parse(a.startsAt) >= Date.parse(b.endsAt) || Date.parse(b.startsAt) >= Date.parse(a.endsAt)) return false;
  return a.targets.some((t) => !!targetFor(b, t.tier, t.period));
}

/**
 * العدّاد على ساعة الخادم: serverNow وصل عند clientReceivedAt (ساعة المتصفح)،
 * ثم نضيف الزمن المنقضي فقط، فلا يؤثر خطأ ساعة المتصفح.
 */
export function countdown(endsAt: string, serverNow: string, clientReceivedAt: number, clientNow: number) {
  const now = Date.parse(serverNow) + (clientNow - clientReceivedAt);
  const left = Math.max(0, Date.parse(endsAt) - now);
  const s = Math.floor(left / 1000);
  return {
    done: left === 0,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

// مواعيد العروض تُدخل وتُعرض بتوقيت عمّان (+03:00 ثابت منذ 2022) مهما كانت ساعة جهاز الأدمن.
const AMMAN_OFFSET_MS = 3 * 3600 * 1000;

/** من قيمة input[type=datetime-local] إلى ISO، أو "" إن كانت ناقصة. */
export function ammanToIso(local: string): string {
  const ms = Date.parse(`${local}:00+03:00`);
  return Number.isNaN(ms) ? "" : new Date(ms).toISOString();
}

export function isoToAmman(iso: string): string {
  return new Date(Date.parse(iso) + AMMAN_OFFSET_MS).toISOString().slice(0, 16);
}

/** ما يُرسل إلى المتصفح عن عرض مطبَّق: لا رابط دفع ولا اسم داخلي ولا حد استخدام. */
export type OfferView = {
  promotionId: string;
  tier: Tier;
  period: Period;
  base: number;
  final: number;
  discount: number;
  endsAt: string;
  titleAr: string;
  titleEn: string | null;
  descriptionAr: string;
  descriptionEn: string | null;
  newOnly: boolean;
};

export function offerViews(promos: Promotion[], user: PromoUser | null, now: number): OfferView[] {
  const views: OfferView[] = [];
  for (const tier of ["basic", "pro"] as Tier[]) {
    for (const period of ["monthly", "yearly"] as Period[]) {
      const q = computeQuote({ tier, period, promos, user, now });
      const p = promos.find((x) => x.id === q.promotionId);
      if (!p) continue;
      views.push({
        promotionId: p.id,
        tier,
        period,
        base: q.base,
        final: q.final,
        discount: q.discount,
        endsAt: p.endsAt,
        titleAr: p.titleAr,
        titleEn: p.titleEn,
        descriptionAr: p.descriptionAr ?? "",
        descriptionEn: p.descriptionEn ?? null,
        newOnly: p.audience === "new",
      });
    }
  }
  return views;
}
