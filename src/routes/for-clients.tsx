import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DoorHero, FeatureIcon } from "@/components/site/DoorScene";
import doorBride from "@/assets/door-bride-tall.jpg";
import { RiseIn } from "@/components/site/Reveal";
import { Search, Shield, Star, MessageCircle, Camera, Lock, Eye, Heart, FileCheck, Bell, ReceiptText, ArrowLeft } from "lucide-react";
import { t, tx } from "@/i18n";
import { useState } from "react";

export const Route = createFileRoute("/for-clients")({
  head: () => ({
    meta: [
      { title: t("للعملاء — لماذا هالِس؟ | حجز مصوّرات الأعراس بثقة") },
      { name: "description", content: t("اعثري على مصوّرة عرسك في الأردن، شاهدي الأعمال والأسعار المكتوبة، واحجزي مع تتبّع لطلبكِ من الموافقة حتى تسليم الصور.") },
      { property: "og:title", content: t("للعملاء — لماذا هالِس؟") },
      { property: "og:description", content: t("حجز مصوّرات الأعراس في الأردن بأسعار وشروط واضحة قبل الدفع.") },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/for-clients" }],
  }),
  component: ForClientsPage,
});

// الأهم أولاً: ثلاثة أسباب، والباقي خلف زر
const FEATURES = [
  { icon: Search, title: "السعر واليوم قبل أي رسالة", desc: "الباقات بأسعارها والأيام المحجوزة ظاهرة على صفحة المصوّرة، فلا تسألين «كم؟» و«هل أنتِ متاحة؟»." },
  { icon: ReceiptText, title: "إثبات عربون موثّق", desc: "ارفعي إثبات تحويل العربون مباشرة من رابط التتبع. المصوّرة ترى الإشعار فوراً وتؤكّد." },
  { icon: Eye, title: "تتبّع كامل لحجزكِ", desc: "صفحة تتبّع خاصة بكِ ترين فيها مرحلة الحجز: بانتظار العربون، مؤكّد، يوم التصوير، قيد التحرير، جاهز للتسليم." },
  { icon: Shield, title: "شارة توثيق واضحة", desc: "لا يظهر في البحث إلا من أكملت إعداد ملفها واشتراكها فعّال. وشارة «موثّقة» تظهر لمن راجعنا هويتها وأعمالها، ولا تُشترى مع أي باقة، ويمكنكِ عرض الموثّقات وحدهنّ بفلتر واحد." },
  { icon: Search, title: "ابحثي بسهولة", desc: "فلترة دقيقة حسب المدينة والسعر والتقييم والتوفّر في تاريخ معيّن وفريق العمل — حتى لا تضيّعي وقتك." },
  { icon: Star, title: "تقييمات حقيقية", desc: "التقييم يُكتب فقط من رابط خاص يصل للعميلة بعد اكتمال حجزها — لا يمكن لأي زائر إضافة تقييم." },
  { icon: MessageCircle, title: "تواصل مباشر داخل الموقع", desc: "راسلي المصوّرة من صفحة متابعة حجزكِ واتفقي على التفاصيل — كل المحادثة محفوظة في مكان واحد." },
  { icon: Lock, title: "خصوصية مدفوعاتك", desc: "بيانات الدفع (CliQ أو المحفظة أو البنك) ورقم المصوّرة تظهر لكِ فقط بعد موافقتها على طلبكِ — لا تُنشر للعموم." },
  { icon: FileCheck, title: "عقد رقمي", desc: "إذا أرسلت لكِ المصوّرة عقداً، توقّعينه إلكترونياً من هاتفكِ. يوضّح التفاصيل المتفق عليها ويبقى محفوظاً مع حجزكِ." },
  { icon: Bell, title: "تذكيرات تلقائية", desc: "تنبيهات للموعد، للعربون، ولاستلام الصور — حتى لا تنسي شيئاً." },
  { icon: Camera, title: "معرض تسليم خاص", desc: "صور عرسكِ تصلكِ في معرض إلكتروني خاص ومحمي — تستطيعين تحميلها أو مشاركتها." },
  { icon: Heart, title: "دعم بشري بالعربية", desc: "راسلينا بالعربية إذا واجهتِ أي مشكلة في الحجز أو الدفع، ونردّ خلال يومي عمل.", link: "/contact", linkText: "تواصلي مع الدعم" },
];

const MAIN = 3;

function ForClientsPage() {
  const [showAll, setShowAll] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <DoorHero
          eyebrow={t("للعميلة")}
          lines={[t("احجزي مصوّرة عرسكِ"), t("بسعر واتفاق واضحين")]}
          text={t("هالِس منصّة متخصّصة في مصوّرات الأعراس في الأردن. ترين السعر وسياسة الإلغاء قبل التحويل، ويبقى إيصال العربون وتفاصيل الاتفاق محفوظة في صفحة حجزكِ.")}
          img={doorBride}
          alt={t("باقة ورد بيد العروس")}
          aside={
            <>
              <div className="site-meta text-muted-foreground">{t("التقييمات")}</div>
              <div className="mt-1 font-serif text-lg leading-relaxed">{t("تقييمات فقط من عرائس أكملن الحجز")}</div>
            </>
          }
        >
            <Link to="/search" className="bg-charcoal text-ivory px-6 py-3 rounded-full site-action hover:opacity-90 dark:bg-gold dark:text-charcoal inline-flex items-center gap-2">
              {t("ابدئي البحث الآن")}{" "}<ArrowLeft className="h-4 w-4" />
            </Link>
            <Link to="/guide" className="border border-border px-6 py-3 rounded-full site-action hover:bg-secondary">{t("كيف يعمل الحجز؟")}</Link>
        </DoorHero>

        <section className="container-editorial py-12 sm:py-20">
          <div className="mb-10 sm:mb-14">
            <div className="site-meta text-muted-foreground mb-2">{t("لماذا نحن")}</div>
            <h2 className="site-section">{t("ثلاثة أسباب لاختيار هالِس")}</h2>
          </div>
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-3">
            {(showAll ? FEATURES : FEATURES.slice(0, MAIN)).map((f, i) => (
              <RiseIn key={f.title} index={i}>
                <div className="flex gap-5 border-t border-border pt-6 sm:block">
                  <FeatureIcon icon={f.icon} className="sm:mb-5" />
                  <div>
                    <h3 className="site-title mb-2">{tx(f.title)}</h3>
                    <p className="site-copy">{tx(f.desc)}</p>
                    {(f as any).link && (
                      <a href={(f as any).link} className="mt-3 inline-flex items-center gap-1.5 site-action hover:underline">
                        {tx((f as any).linkText)} <ArrowLeft className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </RiseIn>
            ))}
          </div>
          {!showAll && (
            <div className="mt-12 flex">
              <button type="button" onClick={() => setShowAll(true)} className="rounded-full border border-border px-6 py-2.5 site-action hover:bg-secondary">{t("عرض باقي المزايا")}</button>
            </div>
          )}
        </section>

        <section className="container-editorial">
          <h2 className="site-title mb-4">{t("جاهزة لتجدي مصوّرتك؟")}</h2>
          <p className="site-copy mb-5 max-w-xl">{t("ابدئي البحث الآن وقارني الأعمال والأسعار والتوفّر في مكان واحد.")}</p>
          <Link to="/search" className="inline-flex items-center gap-2 site-action rounded-full bg-primary px-7 py-3 text-primary-foreground transition hover:opacity-90 active:scale-[0.98]">
            {t("ابحثي عن مصوّرة")} <ArrowLeft className="h-4 w-4" />
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
