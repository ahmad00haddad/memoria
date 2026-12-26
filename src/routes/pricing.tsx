import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { useAuthState } from "@/hooks/use-auth-state";
import { t, tx } from "@/i18n";
import { useEffect, useState } from "react";
import { useOffers } from "@/hooks/use-offers";
import { PromoPrice } from "@/components/site/PromoPrice";
import { PromoViewed, trackPromo } from "@/lib/promo-track";
import { mobileHidden, MobileMoreButton } from "@/components/site/MobileMore";
import { PRICES, FREE_DAYS, GRACE_DAYS, PRO_PHOTOS, type Period } from "@/lib/plans";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: t("الباقات والأسعار — Halesse · هالِس") },
      { name: "description", content: t("باقات اشتراك مرنة للمصوّرات على منصّة هالِس — بدون عمولة على الحجوزات، وأدوات كاملة لإدارة الأعمال.") },
      { property: "og:title", content: t("الباقات والأسعار — Halesse") },
      { property: "og:description", content: t("اشتراك ثابت شهري أو سنوي، بدون نسبة من حجوزاتك.") },
      { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/pricing" },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/pricing" }],
  }),
  component: PricingPage,
});

const FEATURES = [
  "صفحة عامة برابط @username",
  "استقبال الحجوزات والعربون (CliQ أو محفظة أو بنك)",
  "تقويم ذكي وحجوزات يدوية",
  `باقات بلا حد و${PRO_PHOTOS} صورة`,
  "عروض الأسعار: العروس تقترح سعراً وأنتِ تقرّرين",
  "عقود رقمية بتوقيع إلكتروني تحفظ حقّكِ",
  "قوالب واتساب جاهزة لكل مرحلة من الحجز",
  "تقارير الدخل والحجوزات",
  "إشعارات الإيميل وتيليغرام",
  "شارة التوثيق ✓ مجاناً بعد مراجعة ملفكِ",
];

// كيف تنتهي الفترة المجانية — مطابق لما تطبّقه قاعدة البيانات
const FREE_RULES = [
  `مجاناً من يوم التسجيل، وبحد أقصى ${FREE_DAYS} يوماً`,
  `عند تأكيد أول عربون عبر صفحتكِ يبقى لكِ ${GRACE_DAYS} أيام لتفعيل الاشتراك`,
  "الحجوزات التي تضيفينها يدوياً لا تُنهي الفترة المجانية",
  "بدون بطاقة، ولا خصم تلقائي",
];

function PricingPage() {
  const { loading: authLoading, isPhotographer } = useAuthState();
  const [period, setPeriod] = useState<Period>("yearly");
  const yearly = period === "yearly";
  const per = yearly ? t("/ سنة") : t("/ شهر");
  const proSaving = PRICES.pro.monthly * 12 - PRICES.pro.yearly;
  const { offerFor } = useOffers(authLoading ? null : isPhotographer ? "photographer" : "visitor");
  const proOffer = offerFor("pro", period);
  // عرض على الشهري فقط: نفتح الصفحة عليه حتى لا يختفي خلف «سنوي».
  const monthlyOnly =
    !!offerFor("pro", "monthly") && !offerFor("pro", "yearly");
  useEffect(() => { if (monthlyOnly) setPeriod("monthly"); }, [monthlyOnly]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="container-editorial py-12 sm:py-20">
        <div className="mx-auto mb-10 max-w-[720px] sm:mb-14">
          <div className="inline-flex items-center gap-2 site-meta text-muted-foreground mb-3">
            {t("اشتراك المصوّرات")}
          </div>
          <h1 className="site-headline mb-3">{t("باقة واحدة، بكل الميزات")}</h1>
          <p className="site-meta text-muted-foreground mb-3">{t("هذه الصفحة للمصوّرات فقط — استخدام المنصة مجاني للعميلات.")}</p>
          <p className="site-copy">
            {t("تدفعين بعد أن تستفيدي: مجاناً حتى أول عربون تؤكّدينه، أو 90 يوماً كحد أقصى. بدون عمولة على حجوزاتكِ.")}
          </p>
        </div>


        <div className="mx-auto max-w-[720px] text-foreground">
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-8">
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 sm:flex-col sm:items-start sm:justify-start">
              <h2 className="site-title">{t("مجاناً حتى أول عربون")}</h2>
              <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                <span className="font-serif text-3xl">0</span>
                <span className="text-sm text-muted-foreground">{t("د.أ")}</span>
              </div>
            </div>
            <FeatureList items={FREE_RULES} />
          </div>

          <div className="mt-12 sm:mt-16">
            <div className="mb-2 site-meta text-muted-foreground">{t("بعد الفترة المجانية")}</div>
            <h2 className="site-section mb-4">{t("اشتراك هالِس")}</h2>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
              <div className="min-w-0 max-w-full">
                {proOffer ? (
                  <div className="[&_.font-serif]:!text-[44px] sm:[&_.font-serif]:!text-[56px]">
                    <PromoViewed offer={proOffer.offer} />
                    <PromoPrice offer={proOffer.offer} clock={proOffer.clock} per={per} />
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                      <span className="font-serif text-[44px] leading-none sm:text-[56px]">
                        {yearly ? PRICES.pro.yearly : PRICES.pro.monthly}
                      </span>
                      <span className="text-sm">{t("د.أ")}</span>
                      <span className="text-sm text-muted-foreground">{per}</span>
                    </div>
                    {yearly ? (
                      <span className="site-meta text-muted-foreground">
                        {t("وفّري {0} د.أ سنويًا", [proSaving])}
                      </span>
                    ) : (
                      <button type="button" onClick={() => setPeriod("yearly")} className="site-action min-h-11 text-start text-muted-foreground underline underline-offset-4">
                        {t("ادفعي سنوياً ووفّري {0} د.أ (شهران مجاناً)", [proSaving])}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="inline-flex max-w-full rounded-full border border-border p-1" role="radiogroup" aria-label={t("مدة الاشتراك")}>
                {(["monthly", "yearly"] as Period[]).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={period === k} onClick={() => setPeriod(k)}
                    className={`site-action min-h-11 min-w-11 rounded-full px-4 ${period === k ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                    {k === "monthly" ? t("شهري") : t("سنوي")}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link
                to={authLoading || isPhotographer ? "/dashboard/subscription" : "/photographers/join"}
                search={proOffer && (authLoading || isPhotographer) ? ({ plan: "pro", period } as never) : undefined}
                onClick={() => proOffer && trackPromo("click", proOffer.offer)}
                className="site-action inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-center text-primary-foreground sm:w-auto"
              >
                {proOffer ? t("اشتركي بسعر العرض") : authLoading || isPhotographer ? t("فعّلي الاشتراك") : t("ابدئي مجانًا")}
              </Link>
              {(authLoading || isPhotographer) && (
                <Link to="/dashboard" className="site-action inline-flex min-h-11 items-center text-start text-muted-foreground underline underline-offset-4">
                  {t("افتحي لوحة التحكم")}
                </Link>
              )}
            </div>

            <hr className="my-8 border-0 border-t border-border" />
            <FeatureList items={FEATURES} columns />
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-[720px] site-meta text-muted-foreground">
          {t("الأسعار للمصوّرات على المنصّة فقط. العملاء يستخدمون الموقع مجانًا.")}
        </div>
      </section>
      <Footer />
    </div>
  );
}

// على الهاتف: أول ٤ مزايا ظاهرة والباقي خلف «عرض الكل».
function FeatureList({ items, columns = false }: { items: string[]; columns?: boolean }) {
  const [open, setOpen] = useState(false);
  const LIMIT = 4;
  const total = items.length;
  return (
    <div className="min-w-0">
      <ul className={columns ? "grid gap-x-8 gap-y-2 sm:grid-cols-2" : "space-y-2"}>
        {items.map((f, i) => (
          <li key={f} className={`items-start gap-2 site-copy text-sm ${mobileHidden(i, LIMIT, open) ? "hidden sm:flex" : "flex"}`}>
            <Check className="h-4 w-4 text-muted-foreground mt-1.5 flex-shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{tx(f)}</span>
          </li>
        ))}
      </ul>
      <MobileMoreButton total={total} limit={LIMIT} open={open} onToggle={() => setOpen((v) => !v)} className="mt-3 !min-h-11 !justify-start" />
    </div>
  );
}
