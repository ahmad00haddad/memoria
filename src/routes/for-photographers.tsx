import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DoorHero, DoorIcon, OpenDoor } from "@/components/site/DoorScene";
import doorPhotographer from "@/assets/door-photographer-tall.jpg";
import { RiseIn } from "@/components/site/Reveal";
import { Calendar, FileSignature, MessageCircle, ListChecks, BarChart3, Bell, Camera, Image as ImageIcon, Lock, Smartphone, Globe, Sparkles, ArrowLeft, Wallet, ShieldCheck, Users } from "lucide-react";
import { useAuthState } from "@/hooks/use-auth-state";
import { t, tx } from "@/i18n";
import { useState } from "react";

export const Route = createFileRoute("/for-photographers")({
  head: () => ({
    meta: [
      { title: t("للمصوّرات — انضمي إلى هالِس | إدارة كاملة لأعمال التصوير") },
      { name: "description", content: t("صفحة عامة احترافية، نظام حجوزات، عقود رقمية، تذكيرات تلقائية، قوالب واتساب جاهزة، تقارير مالية، ومزامنة Google Calendar — كل ما تحتاجينه لإدارة استوديوك من مكان واحد.") },
      { property: "og:title", content: t("للمصوّرات — انضمي إلى هالِس") },
      { property: "og:description", content: t("نظام إدارة كامل لأعمال مصوّرات الأعراس.") },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/for-photographers" }],
  }),
  component: ForPhotographersPage,
});

// الأهم أولاً: ثلاث مشاكل نحلّها، والباقي خلف زر
const FEATURES = [
  { icon: ListChecks, title: "حجز بلا رسائل", desc: "زبونتكِ ترى الباقات والأسعار وترسل الطلب من رابطكِ. توافقين أو تعتذرين ضمن المهلة التي تحدّدينها." },
  { icon: Wallet, title: "عربون موثّق", desc: "تحوّل العربون لكِ مباشرة وترفع الإيصال، وتؤكّدين الاستلام بعد فحص حسابكِ. كل شيء محفوظ مع الحجز." },
  { icon: Calendar, title: "لا تضارب مواعيد", desc: "الأيام المحجوزة تُغلق تلقائياً على صفحتكِ، وتتزامن مع Google Calendar." },
  { icon: Globe, title: "صفحة عامة احترافية", desc: "صفحة بِرابط خاص (@username) تعرضين فيها أعمالك، باقاتك، وتقييماتك — جاهزة للمشاركة على إنستغرام والواتساب." },
  { icon: FileSignature, title: "عقود رقمية بتوقيع إلكتروني", desc: "قوالب عقود جاهزة بالعربية، يوقّعها العميل من الجوال، ويُحفظ مع كل توقيع تاريخه وعنوان IP." },
  { icon: MessageCircle, title: "قوالب واتساب جاهزة", desc: "6 قوالب جاهزة (ترحيب، طلب عربون، تذكير، تسليم...) بمتغيّرات تلقائية {{اسم العميل}} {{التاريخ}} — توفّر ساعات." },
  { icon: BarChart3, title: "تقارير مالية شفّافة", desc: "إيراداتك الشهرية، حسب الخدمة، حسب الحالة. تصدير CSV لمحاسبك أو سجلاتك الضريبية." },
  { icon: Camera, title: "لوحة متابعة الإنتاج (Kanban)", desc: "اسحبي كل حجز بين المراحل: بانتظار الجلسة، تصوير، اختيار، تحرير، جاهز للتسليم. سهلة من الهاتف." },
  { icon: ImageIcon, title: "معرض تسليم خاص بالعميل", desc: "ارفعي الصور النهائية في معرض محمي. العميل يحمّلها برابطه الخاص فقط — مع علامة مائية اختيارية." },
  { icon: Bell, title: "تذكيرات تلقائية بالبريد", desc: "تذكير العميل قبل الموعد، تذكيرك بمواعيد التسليم، تنبيه عند انتهاء صلاحية رابط التتبّع." },
  { icon: Users, title: "برنامج إحالة مربح", desc: "ادعي زميلة لتنضم: عند أول اشتراك مدفوع لها يُضاف 14 يوماً مجاناً لاشتراكك." },
  { icon: Lock, title: "خصوصية بيانات الدفع", desc: "بيانات الدفع (CliQ أو محفظة أو بنك) ورقمكِ تظهر للعروس فقط بعد موافقتكِ على طلبها — لا للعموم." },
  { icon: ShieldCheck, title: "روابط تتبّع آمنة بصلاحية محدودة", desc: "كل رابط حجز للعميل صالح 90 يوماً فقط، وقابل للتجديد بنقرة — حماية من تسريب الروابط القديمة." },
  { icon: Smartphone, title: "يعمل على الجوال أثناء الأعراس", desc: "كل اللوحات مصمّمة للهاتف أولاً — حدّثي حالة حجز أو ردّي على عميل وأنتِ في موقع التصوير." },
  { icon: Sparkles, title: "مجاناً حتى أول عربون", desc: "ابدئي بدون بطاقة وبكل الميزات. تدفعين فقط بعد أن يصلكِ أول عربون عبر صفحتكِ، أو بعد 90 يوماً." },
];

const MAIN = 3;

function ForPhotographersPage() {
  const { authed, isPhotographer } = useAuthState();
  const [showAll, setShowAll] = useState(false);
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <DoorHero
          eyebrow={t("للمصوّرات")}
          lines={[t("إدارة كاملة لاستوديوكِ"), t("من مكان واحد")]}
          text={t("هالِس ليست فقط منصّة عرض — بل نظام إدارة متكامل صُمّم خصيصاً لمصوّرات الأعراس في الأردن. حجوزات، عقود، عرابين، تسليم صور، تقارير، وقوالب واتساب — كل ذلك بالعربية ومن هاتفكِ.")}
          img={doorPhotographer}
          alt={t("مصوّرة تحمل كاميرتها")}
          aside={
            <>
              <div className="font-serif text-4xl tabular-nums">0 <span className="text-sm text-muted-foreground">{t("د.أ")}</span></div>
              <div className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("مجاناً حتى أول عربون")}</div>
            </>
          }
        >
            {authed && isPhotographer ? (
              <Link to="/dashboard" className="bg-charcoal text-ivory px-6 py-3 rounded-full hover:opacity-90 dark:bg-gold dark:text-charcoal inline-flex items-center gap-2">
                {t("انتقلي إلى لوحة التحكم")}{" "}<ArrowLeft className="h-4 w-4" />
              </Link>
            ) : (
              <Link to="/photographers/join" className="bg-charcoal text-ivory px-6 py-3 rounded-full hover:opacity-90 dark:bg-gold dark:text-charcoal inline-flex items-center gap-2">
                {t("انضمّي مجاناً")}{" "}<ArrowLeft className="h-4 w-4" />
              </Link>
            )}
            <Link to="/pricing" className="border border-border px-6 py-3 rounded-full hover:bg-secondary">{t("شاهدي خطط الاشتراك")}</Link>
        </DoorHero>

        <section className="container-editorial py-12 sm:py-20">
          <div className="mb-10 sm:mb-14">
            <div className="text-xs uppercase ltr:tracking-[0.3em] text-gold mb-2">{t("المميّزات")}</div>
            <h2 className="font-serif text-3xl sm:text-4xl">{t("ثلاث مشاكل نحلّها لكِ")}</h2>
            <p className="text-sm text-muted-foreground mt-3 max-w-xl">{t("صُمّمت لطريقة عمل مصوّرات الأعراس في الأردن.")}</p>
          </div>
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-3">
            {(showAll ? FEATURES : FEATURES.slice(0, MAIN)).map((f, i) => (
              <RiseIn key={f.title} index={i}>
                <div className="flex gap-5 sm:block">
                  <DoorIcon icon={f.icon} className="sm:mb-5" />
                  <div>
                    <h3 className="font-serif text-xl sm:text-2xl mb-2">{tx(f.title)}</h3>
                    <p className="text-sm text-muted-foreground leading-loose">{tx(f.desc)}</p>
                  </div>
                </div>
              </RiseIn>
            ))}
          </div>
          {!showAll && (
            <div className="mt-12 flex">
              <button type="button" onClick={() => setShowAll(true)} className="rounded-full border border-border px-6 py-2.5 text-sm hover:bg-secondary">{t("عرض باقي المزايا")}</button>
            </div>
          )}
        </section>

        <OpenDoor title={t("ابدئي اليوم — بدون بطاقة")}>
          <p className="mb-8 max-w-sm leading-loose text-ivory/75">{t("مجاناً حتى أول عربون تؤكّدينه، أو 90 يوماً كحد أقصى. كل الميزات مفتوحة.")}</p>
          <Link to={authed && isPhotographer ? "/dashboard" : "/photographers/join"} className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-charcoal transition hover:opacity-90 active:scale-[0.98]">
            {authed && isPhotographer ? t("انتقلي إلى لوحة التحكم") : t("أنشئي حسابك الآن")} <ArrowLeft className="h-4 w-4" />
          </Link>
        </OpenDoor>
      </main>
      <Footer afterDoor />
    </div>
  );
}
