import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { LightDoor } from "@/components/site/DoorScene";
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
        <div className="text-center max-w-2xl mx-auto mb-12">
          <LightDoor className="mx-auto mb-7 w-11" />
          <div className="inline-flex items-center gap-2 text-xs uppercase ltr:tracking-[0.3em] text-gold mb-3">
            {t("اشتراك المصوّرات")}
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl mb-4">{t("باقة واحدة، بكل الميزات")}</h1>
          <p className="text-xs text-muted-foreground mb-3">{t("هذه الصفحة للمصوّرين فقط — استخدام المنصة مجاني للعملاء.")}</p>
          <p className="text-muted-foreground leading-loose">
            {t("تدفعين بعد أن تستفيدي: مجاناً حتى أول عربون تؤكّدينه، أو 90 يوماً كحد أقصى. بدون عمولة على حجوزاتكِ.")}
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

        <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2 md:gap-8">
          {/* الفترة المجانية */}
          <div className="rounded-b-xl rounded-t-[999px] border border-border bg-card px-6 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28">
            <div className="mb-8 text-center">
            <div className="text-xs uppercase ltr:tracking-[0.25em] text-muted-foreground mb-2">{t("للبداية")}</div>
            <h3 className="font-serif text-2xl mb-1">{t("مجاناً حتى أول عربون")}</h3>
            <div className="text-4xl font-serif my-4 tabular-nums">
              0 <span className="text-xl font-sans">{t("د.أ")}</span>
            </div>
            </div>
            <FeatureList items={FREE_RULES} />
            <Link
              to={authLoading || isPhotographer ? "/dashboard" : "/photographers/join"}
              className="block text-center w-full border border-foreground/70 text-foreground py-3 rounded-full hover:bg-secondary transition-colors"
            >
              {authLoading || isPhotographer ? t("افتحي لوحة التحكم") : t("ابدئي مجانًا")}
            </Link>
          </div>

          {/* الاشتراك */}
          <div className="relative overflow-hidden rounded-b-xl rounded-t-[999px] border border-gold bg-card px-6 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28 shadow-soft">
            {/* the light is on in this door */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-gold/35 to-transparent dark:from-gold/20" />
            <div className="relative mb-8 text-center">
            <div className="text-xs uppercase ltr:tracking-[0.25em] text-gold mb-2">{t("بعد الفترة المجانية")}</div>
            <h3 className="font-serif text-2xl mb-1">{t("اشتراك هالِس")}</h3>
            {proOffer ? (
              <>
                <PromoViewed offer={proOffer.offer} />
                <PromoPrice offer={proOffer.offer} clock={proOffer.clock} per={per} />
              </>
            ) : (
              <>
                <div className="text-4xl font-serif my-4 tabular-nums">
                  {yearly && <span className="mx-2 text-xl text-muted-foreground line-through decoration-gold/70">{PRICES.pro.monthly * 12}</span>}
                  {yearly ? PRICES.pro.yearly : PRICES.pro.monthly} <span className="text-xl font-sans">{t("د.أ")}</span> <span className="text-sm text-muted-foreground">{per}</span>
                </div>
                {yearly ? (
                  <div className="-mt-2 mb-5 inline-block rounded-full bg-gold/15 px-3 py-1 text-xs font-medium text-gold">
                    {t("شهران مجاناً — وفّري {0} د.أ", [proSaving])}
                  </div>
                ) : (
                  <button type="button" onClick={() => setPeriod("yearly")} className="mx-auto mb-5 block text-sm text-gold underline underline-offset-4">
                    {t("ادفعي سنوياً ووفّري {0} د.أ (شهران مجاناً)", [proSaving])}
                  </button>
                )}
              </>
            )}
            </div>
            <FeatureList items={FEATURES} />
            <Link
              to={authLoading || isPhotographer ? "/dashboard/subscription" : "/photographers/join"}
              search={proOffer && (authLoading || isPhotographer) ? ({ plan: "pro", period } as never) : undefined}
              onClick={() => proOffer && trackPromo("click", proOffer.offer)}
              className="block text-center w-full bg-primary text-primary-foreground py-3 rounded-full hover:opacity-90 transition-opacity"
            >
              {proOffer ? t("اشتركي بسعر العرض") : authLoading || isPhotographer ? t("فعّلي الاشتراك") : t("ابدئي مجانًا")}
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

// على الهاتف: أول ٤ مزايا ظاهرة والباقي خلف «عرض الكل».
function FeatureList({ items }: { items: string[] }) {
  const [open, setOpen] = useState(false);
  const LIMIT = 4;
  const total = items.length;
  return (
    <div className="mb-6">
      <ul className="space-y-2">
        {items.map((f, i) => (
          <li key={f} className={`items-start gap-2 text-sm ${mobileHidden(i, LIMIT, open) ? "hidden sm:flex" : "flex"}`}>
            <Check className="h-4 w-4 text-gold mt-0.5 flex-shrink-0" />
            <span>{tx(f)}</span>
          </li>
        ))}
      </ul>
      <MobileMoreButton total={total} limit={LIMIT} open={open} onToggle={() => setOpen((v) => !v)} className="mt-3 !justify-start" />
    </div>
  );
}
