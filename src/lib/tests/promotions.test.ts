import { ammanToIso, isoToAmman, offerViews } from "@/lib/promotions";
import { describe, it, expect } from "vitest";
import { PRICES, TIERS, priceFor, type Period, type Tier } from "@/lib/plans";
import {
  computeQuote,
  countdown,
  promoOverlaps,
  promoSnapshot,
  promoStatus,
  targetPrice,
  type Promotion,
  type PromoUser,
} from "@/lib/promotions";

const NOW = Date.parse("2027-03-10T12:00:00Z");
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const PERIODS: Period[] = ["monthly", "yearly"];
const URL_OK = "https://memoriaa.zbooni.com/products/promo";

function promo(over: Partial<Promotion> = {}): Promotion {
  return {
    id: "p1",
    createdAt: iso(NOW - 10 * DAY),
    titleAr: "عرض",
    titleEn: null,
    discountType: "price",
    audience: "all",
    maxUsesPerUser: 1,
    startsAt: iso(NOW - DAY),
    endsAt: iso(NOW + DAY),
    pausedAt: null,
    archivedAt: null,
    targets: [{ tier: "pro", period: "yearly", value: 160, price: 160, zbooniUrl: URL_OK }],
    ...over,
  };
}

const user = (over: Partial<PromoUser> = {}): PromoUser => ({
  legacyUntil: null,
  approvedCount: 0,
  usedByPromo: {},
  ...over,
});

const quote = (p: Promotion[], u: PromoUser | null = user(), tier: Tier = "pro", period: Period = "yearly", now = NOW) =>
  computeQuote({ tier, period, promos: p, user: u, now });

describe("بلا عروض: السعر مطابق للنظام الحالي", () => {
  const founder = iso(Date.now() + 365 * DAY);
  for (const tier of TIERS)
    for (const period of PERIODS)
      for (const legacyUntil of [null, founder]) {
        it(`${tier} ${period} founder=${!!legacyUntil}`, () => {
          const q = computeQuote({ tier, period, promos: [], user: user({ legacyUntil }), now: Date.now() });
          expect(q.final).toBe(priceFor(tier, period, legacyUntil));
          expect(q.base).toBe(q.final);
          expect(q.discount).toBe(0);
          expect(q.promotionId).toBeNull();
        });
      }
});

describe("حالة العرض", () => {
  const p = promo();
  const start = Date.parse(p.startsAt);
  const end = Date.parse(p.endsAt);

  it("البداية مشمولة والنهاية غير مشمولة", () => {
    expect(promoStatus(p, start - 1)).toBe("scheduled");
    expect(promoStatus(p, start)).toBe("active");
    expect(promoStatus(p, end - 1)).toBe("active");
    expect(promoStatus(p, end)).toBe("expired");
  });

  it("الأولوية: مؤرشف ثم منتهٍ ثم موقوف", () => {
    expect(promoStatus(promo({ archivedAt: iso(NOW) }), NOW)).toBe("archived");
    expect(promoStatus(promo({ pausedAt: iso(NOW) }), NOW)).toBe("paused");
    expect(promoStatus(promo({ pausedAt: iso(NOW) }), end)).toBe("expired");
  });

  it("لا خصم قبل البداية أو بعد النهاية أو عند الإيقاف أو الأرشفة", () => {
    for (const bad of [
      promo({ startsAt: iso(NOW + 1) }),
      promo({ endsAt: iso(NOW) }),
      promo({ pausedAt: iso(NOW) }),
      promo({ archivedAt: iso(NOW) }),
    ]) {
      expect(quote([bad]).final).toBe(PRICES.pro.yearly);
      expect(quote([bad]).promotionId).toBeNull();
    }
  });

  it("التمديد أثناء التشغيل يُبقي العرض فعّالاً", () => {
    const later = NOW + 2 * DAY;
    expect(quote([promo()], user(), "pro", "yearly", later).promotionId).toBeNull();
    expect(quote([promo({ endsAt: iso(NOW + 5 * DAY) })], user(), "pro", "yearly", later).final).toBe(160);
  });
});

describe("السعر والأهداف", () => {
  it("يعطي الأساسي والخصم والنهائي", () => {
    expect(quote([promo()])).toMatchObject({ base: 200, final: 160, discount: 40, promotionId: "p1", endsAt: iso(NOW + DAY) });
  });

  it("سنوي Pro فقط لا يمس الشهري ولا Basic", () => {
    expect(quote([promo()], user(), "pro", "monthly").promotionId).toBeNull();
    expect(quote([promo()], user(), "basic", "yearly").promotionId).toBeNull();
  });

  it("هدف بلا رابط زبوني لا يُطبَّق", () => {
    const p = promo({ targets: [{ tier: "pro", period: "yearly", value: 160, price: 160, zbooniUrl: "" }] });
    expect(quote([p]).final).toBe(200);
  });

  it("سعر لا يقل عن الأساسي، أو غير موجب، لا يُطبَّق", () => {
    for (const price of [200, 250, 0, -5, Number.NaN]) {
      const p = promo({ targets: [{ tier: "pro", period: "yearly", value: price, price, zbooniUrl: URL_OK }] });
      expect(quote([p]).final).toBe(200);
      expect(quote([p]).promotionId).toBeNull();
    }
  });

  it("عند تطابق أكثر من عرض: الأرخص ثم الأقدم، مهما كان الترتيب", () => {
    const cheap = promo({ id: "cheap", targets: [{ tier: "pro", period: "yearly", value: 150, price: 150, zbooniUrl: URL_OK }] });
    const older = promo({ id: "older", createdAt: iso(NOW - 20 * DAY) });
    expect(quote([promo(), cheap]).promotionId).toBe("cheap");
    expect(quote([promo(), older]).promotionId).toBe("older");
    expect(quote([older, promo()]).promotionId).toBe("older");
  });
});

describe("حاسبة سعر الهدف", () => {
  it("نسبة ومبلغ ثابت وسعر مخصّص بثلاث منازل", () => {
    expect(targetPrice(15, "percent", 15)).toBe(12.75);
    expect(targetPrice(20, "percent", 33)).toBe(13.4);
    expect(targetPrice(200, "fixed", 40.5)).toBe(159.5);
    expect(targetPrice(200, "price", 160)).toBe(160);
  });

  it("يرفض القيم غير المنطقية", () => {
    expect(targetPrice(200, "percent", 0)).toBeNull();
    expect(targetPrice(200, "percent", 100)).toBeNull();
    expect(targetPrice(200, "fixed", 200)).toBeNull();
    expect(targetPrice(200, "fixed", -1)).toBeNull();
    expect(targetPrice(200, "price", 200)).toBeNull();
    expect(targetPrice(200, "price", 0)).toBeNull();
  });
});

describe("المؤسِّسات: الأقل من السعرين بلا جمع", () => {
  const founder = user({ legacyUntil: iso(NOW + 100 * DAY) });

  it("سعر المؤسِّسة أقل: لا يُربط العرض", () => {
    expect(quote([promo()], founder)).toMatchObject({ base: 70, final: 70, discount: 0, promotionId: null });
  });

  it("العرض أقل: يُطبَّق", () => {
    const p = promo({ targets: [{ tier: "pro", period: "yearly", value: 60, price: 60, zbooniUrl: URL_OK }] });
    expect(quote([p], founder)).toMatchObject({ base: 70, final: 60, discount: 10, promotionId: "p1" });
  });

  it("التساوي: بلا عرض", () => {
    const p = promo({ targets: [{ tier: "pro", period: "yearly", value: 70, price: 70, zbooniUrl: URL_OK }] });
    expect(quote([p], founder).promotionId).toBeNull();
  });

  it("انتهاء صفة المؤسِّسة يعيد السعر العادي", () => {
    expect(quote([], user({ legacyUntil: iso(NOW) })).final).toBe(200);
  });
});

describe("الجمهور وحد الاستخدام", () => {
  it("للجديدات: من لا تملك دفعة معتمدة، والزائرة تراه", () => {
    const p = promo({ audience: "new" });
    expect(quote([p]).final).toBe(160);
    expect(quote([p], null).final).toBe(160);
    expect(quote([p], user({ approvedCount: 1 })).final).toBe(200);
  });

  it("للحاليات: لا تراه الزائرة ولا الجديدة", () => {
    const p = promo({ audience: "existing" });
    expect(quote([p], null).final).toBe(200);
    expect(quote([p]).final).toBe(200);
    expect(quote([p], user({ approvedCount: 2 })).final).toBe(160);
  });

  it("تجاوز الحد يمنع، وحد عرض آخر لا يؤثر", () => {
    expect(quote([promo()], user({ usedByPromo: { p1: 1 } })).final).toBe(200);
    expect(quote([promo()], user({ usedByPromo: { other: 5 } })).final).toBe(160);
    expect(quote([promo({ maxUsesPerUser: 2 })], user({ usedByPromo: { p1: 1 } })).final).toBe(160);
  });

  it("حد فارغ = بلا حد", () => {
    expect(quote([promo({ maxUsesPerUser: null })], user({ usedByPromo: { p1: 99 } })).final).toBe(160);
  });
});

describe("العدّاد يتبع ساعة الخادم", () => {
  const endsAt = iso(NOW + DAY + 3_600_000 + 61_000);
  for (const skew of [-5 * 3_600_000, 0, 5 * 3_600_000]) {
    it(`ساعة المتصفح منزاحة ${skew / 3_600_000} ساعة`, () => {
      const received = NOW + skew;
      expect(countdown(endsAt, iso(NOW), received, received)).toEqual({ done: false, days: 1, hours: 1, minutes: 1, seconds: 1 });
      expect(countdown(endsAt, iso(NOW), received, received + 2 * DAY).done).toBe(true);
    });
  }
});

describe("التعارض بين العروض", () => {
  it("نفس الهدف مع تقاطع زمني", () => {
    expect(promoOverlaps(promo(), promo({ id: "p2" }))).toBe(true);
  });

  it("متتاليان أو هدف مختلف أو أحدهما موقوف أو مؤرشف أو هو نفسه: لا تعارض", () => {
    const a = promo();
    expect(promoOverlaps(a, promo({ id: "p2", startsAt: a.endsAt, endsAt: iso(NOW + 3 * DAY) }))).toBe(false);
    expect(promoOverlaps(a, promo({ id: "p2", targets: [{ tier: "basic", period: "yearly", value: 1, price: 1, zbooniUrl: URL_OK }] }))).toBe(false);
    expect(promoOverlaps(a, promo({ id: "p2", pausedAt: iso(NOW) }))).toBe(false);
    expect(promoOverlaps(a, promo({ id: "p2", archivedAt: iso(NOW) }))).toBe(false);
    expect(promoOverlaps(a, a)).toBe(false);
  });
});

describe("ما يُخزَّن ويُرسل للمتصفح", () => {
  it("لا اسم داخلي ولا رابط زبوني", () => {
    const secret = { ...promo(), internalName: "SECRET-NAME" } as Promotion;
    const text = JSON.stringify([promoSnapshot(secret), quote([secret])]);
    expect(text).not.toContain("SECRET-NAME");
    expect(text).not.toContain("zbooni");
  });
});

describe("amman time", () => {
  it("reads the form value as Amman time, whatever the machine zone", () => {
    expect(ammanToIso("2027-01-01T00:00")).toBe("2026-12-31T21:00:00.000Z");
    expect(isoToAmman("2026-12-31T21:00:00.000Z")).toBe("2027-01-01T00:00");
    expect(ammanToIso("")).toBe("");
  });
});

describe("offer views sent to the browser", () => {
  const now = Date.parse("2027-01-10T00:00:00Z");
  const promo: Promotion = {
    id: "p1",
    createdAt: "2027-01-01T00:00:00Z",
    titleAr: "عرض",
    titleEn: null,
    discountType: "price",
    audience: "all",
    maxUsesPerUser: 1,
    startsAt: "2027-01-01T00:00:00Z",
    endsAt: "2027-02-01T00:00:00Z",
    pausedAt: null,
    archivedAt: null,
    targets: [{ tier: "pro", period: "yearly", value: 160, price: 160, zbooniUrl: "https://memoriaa.zbooni.com/products/x" }],
  };

  it("lists only discounted plans and never leaks the payment link or the limit", () => {
    const views = offerViews([promo], null, now);
    expect(views.map((v) => [v.tier, v.period, v.base, v.final])).toEqual([["pro", "yearly", 200, 160]]);
    expect(JSON.stringify(views)).not.toMatch(/zbooni|maxUses|p1/);
  });

  it("hides existing-only offers from visitors and anything not running", () => {
    expect(offerViews([{ ...promo, audience: "existing" }], null, now)).toEqual([]);
    expect(offerViews([promo], null, Date.parse("2027-02-01T00:00:00Z"))).toEqual([]);
    expect(offerViews([promo], null, Date.parse("2026-12-31T23:59:59Z"))).toEqual([]);
  });
});
