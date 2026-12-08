// ============================================================================
// promotions.admin.server.ts — إدارة العروض (خادمي فقط؛ المستدعي يتحقق أنه أدمن)
// ----------------------------------------------------------------------------
// السعر يُحسب هنا من plans.ts ولا يُقبل من المتصفح، وهنا يُفرض «أقل من الأساسي».
// القاعدة تفرض التعارض والقفل وتكتب audit_logs (save_promotion/set_promotion_state).
// ============================================================================

import { t } from "@/i18n";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { PRICES, isPlanInput, type Period, type Tier } from "@/lib/plans";
import { targetPrice, type Audience, type DiscountType, type Promotion } from "@/lib/promotions";
import { mapPromotionRow } from "@/lib/promotions.server";

export type PromoInput = {
  id: string | null;
  internalName: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  discountType: DiscountType;
  audience: Audience;
  /** null = بلا حد */
  maxUses: number | null;
  startsAt: string;
  endsAt: string;
  /** عند الإنشاء فقط؛ بعده الإيقاف عبر setPromotionState. */
  paused: boolean;
  targets: { tier: Tier; period: Period; value: number; zbooniUrl: string }[];
};

export type AdminPromotion = Promotion & {
  internalName: string;
  descriptionAr: string;
  descriptionEn: string | null;
  /** له دفعات: النوع والأهداف والقيم مقفلة. */
  used: boolean;
  stats: PromoStats;
};

/** من دالة promotion_stats في القاعدة. */
export type PromoStats = {
  views: number;
  viewers: number;
  clicks: number;
  starts: number;
  subscriptions: number;
  revenue: number;
  discount: number;
};

const STAT_KEYS = ["views", "viewers", "clicks", "starts", "subscriptions", "revenue", "discount"] as const;

export type PromoStateAction = "pause" | "resume" | "archive";

export async function listPromotions(now: number = Date.now()) {
  const db = supabaseAdmin as any;
  const { data, error } = await db
    .from("promotions")
    .select("*, promotion_targets(*)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const counted = await db.rpc("promotion_stats");
  if (counted.error) throw new Error(counted.error.message);
  const rows = new Map<string, any>((counted.data ?? []).map((x: any) => [x.promotion_id, x]));
  const statsOf = (id: string) =>
    Object.fromEntries(STAT_KEYS.map((k) => [k, Number(rows.get(id)?.[k] ?? 0)])) as PromoStats;

  const promotions: AdminPromotion[] = (data ?? []).map((r: any) => ({
    ...mapPromotionRow(r),
    internalName: r.internal_name,
    descriptionAr: r.description_ar,
    descriptionEn: r.description_en,
    used: statsOf(r.id).starts > 0,
    stats: statsOf(r.id),
  }));
  return { serverNow: new Date(now).toISOString(), promotions };
}

// روابط المتجر نفسه فقط: رابط متجر آخر يرسل مال العميلة لغيرنا.
function storeHosts(): string[] {
  return Object.entries(process.env)
    .filter(([k, v]) => /^ZBOONI_.+_URL$/.test(k) && v)
    .flatMap(([, v]) => {
      try {
        return [new URL(v as string).hostname];
      } catch {
        return [];
      }
    });
}

const text = (v: unknown, max: number, required = false): string => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > max || (required && !s)) throw new Error(t("أكملي الحقول النصية ضمن الحد المسموح"));
  return s;
};

export async function savePromotion(actor: string, input: PromoInput): Promise<string> {
  if (!["percent", "fixed", "price"].includes(input.discountType)) throw new Error("invalid discount type");
  if (!["all", "new", "existing"].includes(input.audience)) throw new Error("invalid audience");
  if (input.maxUses !== null && !(Number.isInteger(input.maxUses) && input.maxUses >= 1)) {
    throw new Error(t("حد الاستخدام رقم صحيح من 1 فأكثر، أو فارغ بلا حد"));
  }
  const starts = Date.parse(input.startsAt);
  const ends = Date.parse(input.endsAt);
  if (!(ends > starts)) throw new Error(t("موعد النهاية يجب أن يكون بعد البداية"));
  if (!Array.isArray(input.targets) || input.targets.length < 1 || input.targets.length > 4) {
    throw new Error(t("اختاري باقة واحدة على الأقل"));
  }

  const hosts = storeHosts();
  const seen = new Set<string>();
  const targets = input.targets.map((x) => {
    if (!isPlanInput(x)) throw new Error("invalid plan");
    const key = `${x.tier}:${x.period}`;
    if (seen.has(key)) throw new Error("duplicate target");
    seen.add(key);

    const base = PRICES[x.tier][x.period];
    const price = targetPrice(base, input.discountType, x.value);
    if (price === null) throw new Error(t("قيمة الخصم غير صالحة: السعر النهائي يجب أن يكون أقل من {0} وأكبر من صفر", [base]));

    const url = text(x.zbooniUrl, 500, true);
    let host = "";
    try {
      host = new URL(url).hostname;
    } catch {
      /* يُرفض أدناه */
    }
    if (!url.startsWith("https://") || !host.endsWith(".zbooni.com") || (hosts.length && !hosts.includes(host))) {
      throw new Error(t("رابط زبوني غير صالح: انسخي رابط المنتج من متجرك"));
    }
    return { tier: x.tier, period: x.period, value: x.value, price, zbooni_url: url };
  });

  const { data, error } = await (supabaseAdmin as any).rpc("save_promotion", {
    _id: input.id,
    _data: {
      internal_name: text(input.internalName, 120, true),
      title_ar: text(input.titleAr, 120, true),
      title_en: text(input.titleEn, 120),
      description_ar: text(input.descriptionAr, 400),
      description_en: text(input.descriptionEn, 400),
      discount_type: input.discountType,
      audience: input.audience,
      max_uses_per_user: input.maxUses,
      starts_at: new Date(starts).toISOString(),
      ends_at: new Date(ends).toISOString(),
      paused: input.paused === true,
    },
    _targets: targets,
    _actor: actor,
  });
  if (error) throw new Error(promoErrorText(error.message));
  return data as string;
}

export async function setPromotionState(actor: string, id: string, action: PromoStateAction): Promise<void> {
  const { error } = await (supabaseAdmin as any).rpc("set_promotion_state", { _id: id, _action: action, _actor: actor });
  if (error) throw new Error(promoErrorText(error.message));
}

function promoErrorText(message: string): string {
  if (message.includes("PROMO_OVERLAP")) return t("يوجد عرض آخر على نفس الباقة والمدة في نفس الفترة");
  if (message.includes("PROMO_LOCKED")) return t("العرض استُخدم: لا يمكن تغيير نوعه أو باقاته أو أسعاره");
  if (message.includes("PROMO_STILL_RUNNING")) return t("أوقفي العرض أولاً ثم أرشفيه");
  if (message.includes("PROMO_ARCHIVED")) return t("العرض مؤرشف");
  if (message.includes("PROMO_NOT_FOUND")) return t("العرض غير موجود");
  return message;
}
