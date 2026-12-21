import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { RevealWords, RiseIn } from "@/components/site/Reveal";
import { Search, Shield, Star, MessageCircle, Camera, Lock, Eye, Heart, FileCheck, Bell, Receipt, ArrowLeft, Sparkles } from "lucide-react";
import { t, tx } from "@/i18n";
import { useState } from "react";

export const Route = createFileRoute("/for-clients")({
  head: () => ({
    meta: [
      { title: t("للعملاء — لماذا Memoria؟ | حجز مصوّرات الأعراس بثقة") },
      { name: "description", content: t("اعثري على مصوّرة عرسك في الأردن، شاهدي الأعمال والأسعار المكتوبة، واحجزي مع تتبّع لطلبكِ من الموافقة حتى تسليم الصور.") },
      { property: "og:title", content: t("للعملاء — لماذا Memoria؟") },
      { property: "og:description", content: t("حجز مصوّرات الأعراس في الأردن بأسعار وشروط واضحة قبل الدفع.") },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/for-clients" }],
  }),
  component: ForClientsPage,
});

// الأهم أولاً: ثلاثة أسباب، والباقي خلف زر
const FEATURES = [
  { icon: Search, title: "السعر واليوم قبل أي رسالة", desc: "الباقات بأسعارها والأيام المحجوزة ظاهرة على صفحة المصوّرة، فلا تسألين «كم؟» و«هل أنتِ متاحة؟»." },
  { icon: Receipt, title: "إثبات عربون موثّق", desc: "ارفعي إثبات تحويل العربون مباشرة من رابط التتبع. المصوّرة ترى الإشعار فوراً وتؤكّد." },
  { icon: Eye, title: "تتبّع كامل لحجزكِ", desc: "صفحة تتبّع خاصة بكِ ترين فيها مرحلة الحجز: بانتظار العربون، مؤكّد، يوم التصوير، قيد التحرير، جاهز للتسليم." },
  { icon: Shield, title: "شارة توثيق واضحة", desc: "لا يظهر في البحث إلا من أكملت إعداد ملفها واشتراكها فعّال. وشارة «موثّقة» تظهر لمن راجعنا هويتها وأعمالها، ولا تُشترى مع أي باقة، ويمكنكِ عرض الموثّقات وحدهنّ بفلتر واحد." },
  { icon: Search, title: "ابحثي بسهولة", desc: "فلترة دقيقة حسب المدينة والسعر والتقييم والتوفّر في تاريخ معيّن وفريق العمل — حتى لا تضيّعي وقتك." },
  { icon: Star, title: "تقييمات حقيقية", desc: "التقييم يُكتب فقط من رابط خاص يصل للعميلة بعد اكتمال حجزها — لا يمكن لأي زائر إضافة تقييم." },
  { icon: MessageCircle, title: "تواصل مباشر داخل الموقع", desc: "راسلي المصوّرة من صفحة متابعة حجزكِ واتفقي على التفاصيل — كل المحادثة محفوظة في مكان واحد." },
  { icon: Lock, title: "خصوصية مدفوعاتك", desc: "بيانات الدفع (CliQ أو المحفظة أو البنك) ورقم المصوّرة تظهر لكِ فقط بعد موافقتها على طلبكِ — لا تُنشر للعموم." },
  { icon: FileCheck, title: "عقد رقمي عند مصوّرات Pro", desc: "إذا أرسلت لكِ المصوّرة عقداً، توقّعينه إلكترونياً من هاتفكِ. يوضّح التفاصيل المتفق عليها ويبقى محفوظاً مع حجزكِ." },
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
        <section className="container-editorial py-16 sm:py-24 text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-gold mb-3">{t("للعميلة")}</div>
          <h1 className="font-serif text-4xl sm:text-5xl leading-tight mb-4"><RevealWords lines={[t("احجزي مصوّرة عرسكِ"), t("بسعر واتفاق واضحين")]} /></h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {t("Memoria منصّة متخصّصة في مصوّرات الأعراس في الأردن. ترين السعر وسياسة الإلغاء قبل التحويل، ويبقى إيصال العربون وتفاصيل الاتفاق محفوظة في صفحة حجزكِ.")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/search" className="bg-charcoal text-ivory px-6 py-3 rounded-sm hover:opacity-90 inline-flex items-center gap-2">
              {t("ابدئي البحث الآن")}{" "}<ArrowLeft className="h-4 w-4" />
            </Link>
            <Link to="/guide" className="border border-border px-6 py-3 rounded-sm hover:bg-secondary">{t("كيف يعمل الحجز؟")}</Link>
          </div>
        </section>

        <section className="container-editorial pb-16">
          <div className="text-center mb-12">
            <div className="text-xs uppercase tracking-[0.3em] text-gold mb-2">{t("لماذا نحن")}</div>
            <h2 className="font-serif text-3xl sm:text-4xl">{t("ثلاثة أسباب لاختيار Memoria")}</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(showAll ? FEATURES : FEATURES.slice(0, MAIN)).map((f, i) => {
              const Icon = f.icon;
              return (
                <RiseIn key={f.title} index={i}>
                <div className="group h-full rounded-sm border border-border bg-card p-6 hover:border-gold/40 hover:shadow-elegant transition">
                  <div className="grid h-11 w-11 place-items-center rounded-sm bg-gold/10 text-gold mb-4 transition-colors duration-500 group-hover:bg-gold group-hover:text-charcoal">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-xl mb-2">{tx(f.title)}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{tx(f.desc)}</p>
                  {(f as any).link && (
                    <a href={(f as any).link} className="inline-block mt-3 text-sm text-gold hover:underline">
                      {tx((f as any).linkText)} &larr;
                    </a>
                  )}
                </div>
                </RiseIn>
              );
            })}
          </div>
          {!showAll && (
            <div className="mt-8 flex justify-center">
              <button type="button" onClick={() => setShowAll(true)} className="rounded-full border border-border px-6 py-2.5 text-sm hover:bg-secondary">{t("عرض باقي المزايا")}</button>
            </div>
          )}
        </section>

        <section className="bg-secondary/40 py-16">
          <div className="container-editorial text-center">
            <Sparkles className="h-10 w-10 text-gold mx-auto mb-4" />
            <h2 className="font-serif text-3xl mb-3">{t("جاهزة لتجدي مصوّرتك؟")}</h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">{t("ابدئي البحث الآن وقارني الأعمال والأسعار والتوفّر في مكان واحد.")}</p>
            <Link to="/search" className="bg-gold text-charcoal px-8 py-3 rounded-sm hover:opacity-90 inline-flex items-center gap-2">
              {t("ابحثي عن مصوّرة")}{" "}<ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
