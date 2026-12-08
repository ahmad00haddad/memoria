import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Sparkles, X } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { useAuthState } from "@/hooks/use-auth-state";
import { motion } from "framer-motion";
import { DrawFrame, EASE_OUT } from "@/components/site/Reveal";
import { t, tx } from "@/i18n";
import { useEffect, useState } from "react";
import { useOffers } from "@/hooks/use-offers";
import { PromoPrice } from "@/components/site/PromoPrice";
import { PromoViewed, trackPromo } from "@/lib/promo-track";
import { mobileHidden, MobileMoreButton } from "@/components/site/MobileMore";
import { PRICES, BASIC_LIMITS, PRO_PHOTOS, type Period } from "@/lib/plans";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: t("الباقات والأسعار — Memoria · ميموريا") },
      { name: "description", content: t("باقات اشتراك مرنة للمصوّرات على منصّة ميموريا — بدون عمولة على الحجوزات، وأدوات كاملة لإدارة الأعمال.") },
      { property: "og:title", content: t("الباقات والأسعار — Memoria") },
      { property: "og:description", content: t("اشتراك ثابت شهري أو سنوي، بدون نسبة من حجوزاتك.") },
      { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/pricing" },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/pricing" }],
  }),
  component: PricingPage,
});

const BASIC_FEATURES = [
  "صفحة عامة برابط @username",
  "استقبال الحجوزات والعربون (CliQ أو محفظة أو بنك)",
  "تقويم ذكي وحجوزات يدوية",
  "إشعارات الإيميل وتيليغرام",
  `حتى ${BASIC_LIMITS.packages} باقات و${BASIC_LIMITS.photos} صورة`,
];

// ما ينقص Basic — يظهر مشطوباً حتى تكون المقارنة واضحة
const BASIC_MISSING = [
  "بدون شارة التوثيق",
  "تظهر بعد حسابات Pro في البحث",
  "بدون عقود رقمية ولا عروض أسعار",
  "بدون قوالب واتساب ولا تقارير",
];

const PRO_FEATURES = [
  "كل ما في Basic",
  "شارة التوثيق ✓ أمام كل عروس تزور صفحتكِ",
  "أول النتائج في البحث، قبل حسابات Basic",
  `باقات بلا حد و${PRO_PHOTOS} صورة — ٣ أضعاف Basic`,
  "عروض الأسعار: العروس تقترح سعراً وأنتِ تقرّرين",
  "عقود رقمية بتوقيع إلكتروني تحفظ حقّكِ",
  "قوالب واتساب جاهزة لكل مرحلة من الحجز",
  "تقارير الدخل والحجوزات",
];

// مزايا الدفع السنوي لـPro تحديداً
const PRO_YEARLY_EXTRAS = [
  "سعر ثابت لسنة كاملة بدفعة واحدة",
  "لا تجديد كل شهر ولا انقطاع وسط موسم الأعراس",
];

function PricingPage() {
  const { loading: authLoading, isPhotographer } = useAuthState();
  const [period, setPeriod] = useState<Period>("yearly");
  const yearly = period === "yearly";
  const per = yearly ? t("/ سنة") : t("/ شهر");
  const proSaving = PRICES.pro.monthly * 12 - PRICES.pro.yearly;
  const { offerFor } = useOffers(authLoading ? null : isPhotographer ? "photographer" : "visitor");
  const basicOffer = offerFor("basic", period);
  const proOffer = offerFor("pro", period);
  // عرض على الشهري فقط: نفتح الصفحة عليه حتى لا يختفي خلف «سنوي».
  const monthlyOnly =
    !!(offerFor("basic", "monthly") || offerFor("pro", "monthly")) && !(offerFor("basic", "yearly") || offerFor("pro", "yearly"));
  useEffect(() => { if (monthlyOnly) setPeriod("monthly"); }, [monthlyOnly]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="container-editorial py-16 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gold mb-3">
            <Sparkles className="h-3.5 w-3.5" />{" "}{t("اشتراك المصوّرات")}
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl mb-4">{t("باقات اشتراك المصوّرين")}</h1>
          <p className="text-xs text-muted-foreground mb-3">{t("هذه الصفحة للمصوّرين فقط — استخدام المنصة مجاني للعملاء.")}</p>
          <p className="text-muted-foreground leading-loose">
            {t("ابدئي بـ")}{" "}<span className="text-gold font-semibold">{t("14 يومًا تجربة مجانية")}</span>{" "}{t("بدون أي بطاقة، وفيها كل ميزات Pro. بعدها من {0} د.أ شهريًا.", [PRICES.basic.monthly])}
          </p>
        </div>

        <div className="mb-10 flex justify-center">
          <div className="inline-flex rounded-full border border-border p-1" role="radiogroup" aria-label={t("مدة الاشتراك")}>
            {(["monthly", "yearly"] as Period[]).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={period === k} onClick={() => setPeriod(k)}
                className={`rounded-full px-6 py-2 text-sm transition ${period === k ? "bg-charcoal text-ivory dark:bg-gold dark:text-charcoal" : "text-muted-foreground"}`}>
                {k === "monthly" ? t("شهري") : t("سنوي")}
              </button>
            ))}
          </div>
        </div>

        {/* على الهاتف: البطاقات تتمرّر أفقياً بالسحب بدل أن تتكدّس، وPro أولاً */}
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-4 pb-2 [scrollbar-width:none] md:mx-auto md:grid md:max-w-5xl md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 md:pt-0 md:pb-0">
          {/* Free trial card */}
          <div className="w-[85%] shrink-0 snap-center md:w-auto rounded-sm border border-border bg-card p-6 sm:p-8">
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground mb-2">{t("للبداية")}</div>
            <h3 className="font-serif text-2xl mb-1">{t("تجربة مجانية")}</h3>
            <div className="text-4xl font-serif my-4 tabular-nums">
              0 <span className="text-xl font-sans">{t("د.أ")}</span> <span className="text-sm text-muted-foreground">{t("/ 14 يوم")}</span>
            </div>
            <p className="text-sm text-muted-foreground mb-6">{t("جرّبي كل شيء قبل الالتزام. تبدأ تلقائيًا عند التسجيل.")}</p>
            <Link
              to={authLoading || isPhotographer ? "/dashboard" : "/photographers/join"}
              className="block text-center w-full border border-foreground/70 text-foreground py-3 rounded-sm hover:bg-secondary transition-colors"
            >
              {authLoading || isPhotographer ? t("افتحي لوحة التحكم") : t("ابدئي مجانًا")}
            </Link>
          </div>

          {/* Basic */}
          <div className="w-[85%] shrink-0 snap-center md:w-auto rounded-sm border border-border bg-card p-6 sm:p-8">
            <div className="text-xs uppercase tracking-[0.25em] text-muted-foreground mb-2">{t("للبداية الجدية")}</div>
            <h3 className="font-serif text-2xl mb-1">Basic</h3>
            {basicOffer ? (
              <>
                <PromoViewed offer={basicOffer.offer} />
                <PromoPrice offer={basicOffer.offer} clock={basicOffer.clock} per={per} />
              </>
            ) : (
              <div className="text-4xl font-serif my-4 tabular-nums">
                {yearly ? PRICES.basic.yearly : PRICES.basic.monthly} <span className="text-xl font-sans">{t("د.أ")}</span> <span className="text-sm text-muted-foreground">{per}</span>
              </div>
            )}
            {yearly && !basicOffer && <p className="-mt-2 mb-4 text-xs text-muted-foreground">{t("نفس سعر الشهري × ١٢ — بلا أي توفير")}</p>}
            <FeatureList items={BASIC_FEATURES} extra={BASIC_MISSING} />
            <Link
              to={authLoading || isPhotographer ? "/dashboard/subscription" : "/photographers/join"}
              search={basicOffer && (authLoading || isPhotographer) ? ({ plan: "basic", period } as never) : undefined}
              onClick={() => basicOffer && trackPromo("click", basicOffer.offer)}
              className="block text-center w-full border border-foreground/70 text-foreground py-3 rounded-sm hover:bg-secondary transition-colors"
            >
              {basicOffer ? t("اشتركي بسعر العرض") : t("اختاري Basic")}
            </Link>
          </div>

          {/* Pro */}
          <div className="relative order-first md:order-none w-[85%] shrink-0 snap-center md:w-auto rounded-sm border-2 border-transparent bg-card p-6 sm:p-8 shadow-elegant">
            {/* the gold frame draws itself, then the badge settles onto it */}
            <DrawFrame duration={1.6} />
            <motion.div
              className="absolute -top-3 start-6 bg-gold text-charcoal text-[11px] uppercase tracking-[0.25em] px-3 py-1 rounded-sm"
              initial={{ opacity: 0, y: -10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 1.3, ease: EASE_OUT }}
            >
              {yearly ? t("العرض الأقوى") : t("كل الميزات")}
            </motion.div>
            <div className="text-xs uppercase tracking-[0.25em] text-gold mb-2">{t("للمحترفات")}</div>
            <h3 className="font-serif text-2xl mb-1">Pro</h3>
            {proOffer ? (
              <>
                <PromoViewed offer={proOffer.offer} />
                <PromoPrice offer={proOffer.offer} clock={proOffer.clock} per={per} />
              </>
            ) : (
              <>
                <div className="text-4xl font-serif my-4 tabular-nums">
                  {yearly && <span className="me-2 text-xl text-muted-foreground line-through decoration-gold/70">{PRICES.pro.monthly * 12}</span>}
                  {yearly ? PRICES.pro.yearly : PRICES.pro.monthly} <span className="text-xl font-sans">{t("د.أ")}</span> <span className="text-sm text-muted-foreground">{per}</span>
                </div>
                {(yearly || !basicOffer) && (
                  <div className="-mt-2 mb-3 inline-block rounded-full bg-gold/15 px-3 py-1 text-xs font-medium text-gold">
                    {yearly
                      ? t("شهران مجاناً — وفّري {0} د.أ", [proSaving])
                      : t("بزيادة {0} د.أ فقط عن Basic", [PRICES.pro.monthly - PRICES.basic.monthly])}
                  </div>
                )}
                {yearly && basicOffer ? null : yearly ? (
                  <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
                    {t("فقط {0} د.أ بالسنة أكثر من Basic — أقل من {1} د.أ بالشهر مقابل كل ميزات Pro.", [PRICES.pro.yearly - PRICES.basic.yearly, Math.ceil((PRICES.pro.yearly - PRICES.basic.yearly) / 12)])}
                  </p>
                ) : (
                  <button type="button" onClick={() => setPeriod("yearly")} className="mb-5 block text-start text-sm text-gold underline underline-offset-4">
                    {t("ادفعي سنوياً ووفّري {0} د.أ (شهران مجاناً)", [proSaving])}
                  </button>
                )}
              </>
            )}
            <FeatureList items={yearly ? [...PRO_FEATURES, ...PRO_YEARLY_EXTRAS] : PRO_FEATURES} />
            <Link
              to={authLoading || isPhotographer ? "/dashboard/subscription" : "/photographers/join"}
              search={proOffer && (authLoading || isPhotographer) ? ({ plan: "pro", period } as never) : undefined}
              onClick={() => proOffer && trackPromo("click", proOffer.offer)}
              className="block text-center w-full bg-primary text-primary-foreground py-3 rounded-sm shadow-soft hover:opacity-90 transition-opacity"
            >
              {proOffer ? t("اشتركي بسعر العرض") : t("اختاري Pro")}
            </Link>
          </div>
        </div>

        <div className="text-center mt-16 text-xs text-muted-foreground">
          {t("الأسعار للمصوّرات على المنصّة فقط. العملاء يستخدمون الموقع مجانًا.")}
        </div>
      </section>
      <Footer />
    </div>
  );
}

// على الهاتف: أول ٤ مزايا ظاهرة والباقي خلف «عرض الكل». extra = ما ينقص الباقة (مشطوب).
function FeatureList({ items, extra = [] }: { items: string[]; extra?: string[] }) {
  const [open, setOpen] = useState(false);
  const LIMIT = 4;
  const total = items.length + extra.length;
  return (
    <div className="mb-6">
      <ul className="space-y-2">
        {items.map((f, i) => (
          <li key={f} className={`items-start gap-2 text-sm ${mobileHidden(i, LIMIT, open) ? "hidden sm:flex" : "flex"}`}>
            <Check className="h-4 w-4 text-gold mt-0.5 flex-shrink-0" />
            <span>{tx(f)}</span>
          </li>
        ))}
        {extra.map((f, j) => (
          <li key={f} className={`items-start gap-2 text-sm text-muted-foreground/80 ${mobileHidden(items.length + j, LIMIT, open) ? "hidden sm:flex" : "flex"}`}>
            <X className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{tx(f)}</span>
          </li>
        ))}
      </ul>
      <MobileMoreButton total={total} limit={LIMIT} open={open} onToggle={() => setOpen((v) => !v)} className="mt-3 !justify-start" />
    </div>
  );
}
