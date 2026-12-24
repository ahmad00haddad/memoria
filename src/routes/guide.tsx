import { createFileRoute, Link } from "@tanstack/react-router";
import { getLang, dirOf } from "@/i18n";
import {
  Search, Calendar, FileSignature, CreditCard, Camera, PackageCheck,
  UserPlus, Image as ImageIcon, DollarSign, Bell, MessageSquare, Star,
  ShieldCheck, ArrowLeft, CheckCircle2, ChevronRight, X,
  Smartphone, HeartHandshake, Clock, Ban, Shield, TrendingUp, Wallet,
} from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DoorHead, DoorIcon, LightSteps, OpenDoor } from "@/components/site/DoorScene";
import { t, tx } from "@/i18n";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: t("كيف يعمل الموقع — رحلة العروس والمصوّرة | Halesse") },
      { name: "description", content: t("رحلة العروس من البحث عن مصوّرة حتى استلام الصور، ورحلة المصوّرة من التسجيل حتى تنظيم الحجوزات.") },
      { property: "og:title", content: t("كيف يعمل هالِس — رحلتك خطوة بخطوة") },
      { property: "og:description", content: t("دليل لكل خطوة في المنصّة: للعروس وللمصوّرة.") },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/guide" }],
  }),
  component: GuidePage,
});

type Step = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  bullets?: string[];
};

const clientSteps: Step[] = [
  {
    icon: Search,
    title: "ابحثي عن المصوّرة المناسبة",
    body: "تصفّحي المصوّرات حسب المدينة والتاريخ والسعر والتقييم. شاهدي المعرض والباقات والأسعار قبل أي محادثة.",
    bullets: ["فلترة حسب المدينة والتاريخ والتقييم", "معرض صور حقيقي لكل مصوّرة", "أسعار مكتوبة بدون استفسار مسبق"],
  },
  {
    icon: Calendar,
    title: "اختاري اليوم وأرسلي الطلب",
    body: "التقويم يعرض الأيام المتاحة فقط. إرسال الطلب مجاني، والتاريخ يبقى محجوزاً لكِ حتى تردّ المصوّرة ضمن مهلتها (24 إلى 72 ساعة).",
    bullets: ["الأيام غير المتاحة لا يمكن اختيارها", "اختيار الباقة يعبّئ الوقت تلقائياً", "السعر والعربون وسياسة الإلغاء واضحة قبل الإرسال"],
  },
  {
    icon: CreditCard,
    title: "بعد موافقتها: حوّلي العربون",
    body: "حوّلي العربون مباشرة للمصوّرة خلال 48 ساعة (CliQ أو محفظة أو تحويل بنكي) وارفعي صورة الإيصال من صفحة المتابعة. يتأكّد الحجز بعد أن تؤكّد المصوّرة وصول المبلغ. لا حاجة لبطاقة بنكية.",
  },
  {
    icon: FileSignature,
    title: "وقّعي العقد إن أرسلته المصوّرة",
    body: "بعض المصوّرات يرسلن عقداً رقمياً يحدّد التسليم والخصوصية وسياسة العربون. توقّعينه من هاتفكِ برابط آمن.",
  },
  {
    icon: Camera,
    title: "يوم العرس",
    body: "كل التفاصيل متفق عليها مسبقاً: المكان، الوقت، الباقة، الإضافات. ركّزي على فرحتكِ، والمصوّرة تعرف دورها بالضبط.",
  },
  {
    icon: PackageCheck,
    title: "ادفعي المتبقي واستلمي صوركِ",
    body: "بعد العرس تحوّلين باقي المبلغ للمصوّرة، وتستلمين صوركِ في معرض خاص على صفحة المتابعة، ثم تقيّمين التجربة لتساعدي العرائس بعدكِ.",
  },
];

const photographerSteps: Step[] = [
  {
    icon: UserPlus,
    title: "سجّلي كمصوّرة",
    body: "أنشئي حسابكِ بدون بطاقة. كل الميزات مجاناً حتى أول عربون تؤكّدينه، أو 90 يوماً كحد أقصى.",
  },
  {
    icon: ImageIcon,
    title: "جهّزي ملفكِ",
    body: "نبذة، مدينتكِ، صورة شخصية وغلاف، وطريقة استلام العربون (CliQ أو محفظة أو بنك). وتُنشر صفحتكِ بعد رفع 3 صور على الأقل من أفضل أعمالكِ.",
    bullets: ["رابط مختصر باسمكِ: /photographers/your-name", "رقمكِ لا يظهر للعموم", "تختارين سياسة العربون إذا ألغت العروس"],
  },
  {
    icon: DollarSign,
    title: "حدّدي الأسعار والباقات",
    body: "أنشئي باقات (نصف يوم، يوم كامل، جاهة، فيديو) بأسعار وعربون واضح، وأضيفي أجرة تنقّل لكل كم خارج مدينتكِ.",
  },
  {
    icon: Calendar,
    title: "نظّمي تقويمكِ",
    body: "احجبي الأيام التي لا تتوفّرين فيها، أو اربطي Google Calendar لتُغلق أيامكِ المشغولة تلقائياً. لا تصلكِ طلبات على يوم محجوز.",
  },
  {
    icon: Bell,
    title: "وافقي على الطلبات قبل انتهاء المهلة",
    body: "يصلكِ إشعار فوري بالإيميل أو تيليغرام. توافقين أو تعتذرين خلال المهلة التي تختارينها (24 أو 48 أو 72 ساعة)، ثم تحوّل العروس العربون وتؤكّدين وصوله من تطبيق البنك. المراحل: طلب ← موافقة ← عربون ← مؤكّد ← مكتمل.",
  },
  {
    icon: MessageSquare,
    title: "تواصلي داخل المنصّة",
    body: "رسائل مباشرة مع كل عروس محفوظة مع الحجز، وعقد رقمي وعروض أسعار.",
  },
  {
    icon: PackageCheck,
    title: "سلّمي واستلمي المتبقي",
    body: "ارفعي الصور في معرض خاص بالعروس، علّمي الحجز «تم التسليم»، وسجّلي الدفعة الأخيرة. لوحة التحكم تعرض دخلكِ وحجوزاتكِ القادمة.",
  },
  {
    icon: Star,
    title: "ابني سمعتكِ",
    body: "بعد كل حجز مكتمل تصل العروس رسالة لتقييمكِ. التقييمات تظهر على صفحتكِ، وشارة التوثيق مجانية بعد مراجعة ملفكِ.",
  },
];

const asSteps = (list: Step[]) =>
  list.map((s) => ({ title: tx(s.title), desc: tx(s.body), bullets: s.bullets?.map((b) => tx(b)) }));

function GuidePage() {
  // على الهاتف: رحلة واحدة ظاهرة (تبويبان) والمقارنة مطوية. الشاشات الكبيرة تعرض كل شيء.
  const [journey, setJourney] = useState<"bride" | "photographer">("bride");
  const [showCompare, setShowCompare] = useState(false);
  return (
    <div className="min-h-screen bg-background" dir={dirOf(getLang())}>
      <Header />
      <div className="container-editorial pt-8 sm:pt-16">
        <DoorHead eyebrow={t("دليل شامل خطوة بخطوة")} title={t("كيف يعمل هالِس؟")}>
          {t("رحلتان واضحتان: واحدة للعروس التي تبحث عن مصوّرة تثق بها، وواحدة للمصوّرة التي تريد تنظيم عملها. اختاري رحلتكِ وابدئي.")}
        </DoorHead>
      </div>

      {/* تبويب الرحلتين — للهاتف فقط */}
      <div className="sm:hidden sticky top-14 z-20 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="grid grid-cols-2 rounded-full border border-border p-1" role="tablist">
          {([["bride", t("رحلة العروس")], ["photographer", t("رحلة المصوّرة")]] as const).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={journey === k}
              onClick={() => setJourney(k)}
              className={`rounded-full py-2 text-sm transition ${journey === k ? "bg-charcoal text-ivory dark:bg-gold dark:text-charcoal" : "text-muted-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="container-editorial grid gap-x-16 py-10 sm:py-16 lg:grid-cols-2">
        <section className={journey === "bride" ? "" : "hidden sm:block"}>
          <h2 className="font-serif text-3xl sm:text-4xl">{t("رحلة العروس")}</h2>
          <p className="mb-10 mt-2 text-sm text-muted-foreground">{t("من البحث عن مصوّرة إلى استلام صور العمر")}</p>
          <LightSteps steps={asSteps(clientSteps)} />
        </section>
        <section className={`sm:max-lg:mt-20 ${journey === "photographer" ? "" : "hidden sm:block"}`}>
          <h2 className="font-serif text-3xl sm:text-4xl">{t("رحلة المصوّرة")}</h2>
          <p className="mb-10 mt-2 text-sm text-muted-foreground">{t("من التسجيل إلى إدارة عمل احترافي متكامل")}</p>
          <LightSteps steps={asSteps(photographerSteps)} />
        </section>
      </div>

      {/* Comparison section */}
      <section className="container-editorial py-12 sm:py-16">
        <div className="mb-8 sm:mb-12">
          <div className="mb-2 text-xs text-gold">{t("لماذا هالِس أفضل؟")}</div>
          <h2 className="font-serif text-3xl text-foreground sm:text-4xl">
            {t("الفرق بيننا وبين")}{" "}<span className="text-primary">{t("إنستغرام")}</span>{" "}{t("و")}{getLang() === "en" && " "}<span className="text-primary">{t("واتساب")}</span>
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            {t("نحن لا نعرض صوراً فحسب — نؤسّس تجربة حجز احترافية كاملة تحمي العروسين والمصوّرين معاً.")}
          </p>
        </div>

        <div className="sm:hidden flex justify-center">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            aria-expanded={showCompare}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-2.5 text-sm text-foreground hover:bg-secondary"
          >
            {showCompare ? t("إخفاء المقارنة") : t("عرض المقارنة")}
            <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showCompare ? "rotate-180" : ""}`} />
          </button>
        </div>
        <div className={`${showCompare ? "mt-6" : "hidden"} sm:block sm:mt-0`}>
        <div className="overflow-hidden rounded-xl border bg-card">
          {/* Header row */}
          <div className="grid grid-cols-3 border-b bg-muted/40 text-sm font-semibold text-foreground">
            <div className="border-e px-4 py-3 text-center sm:py-4">{t("النقطة")}</div>
            <div className="border-e px-4 py-3 text-center sm:py-4">{t("هالِس")}</div>
            <div className="px-4 py-3 text-center sm:py-4">{t("إنستغرام / واتساب")}</div>
          </div>

          {/* Rows */}
          {[
            {
              label: t("حجز المواعيد"),
              icon: Calendar,
              us: t("تقويم حيّ لا يقبل التعارض، وردّ خلال 24 إلى 72 ساعة أو يُلغى الطلب تلقائياً"),
              them: t("رسائل متكررة وانتظار ردّ قد يستمر أياماً"),
            },
            {
              label: t("الأسعار والباقات"),
              icon: Wallet,
              us: t("أسعار شفافة وباقات محددة — لا مفاجآت"),
              them: t("«تواصلي خاصّاً» أو أسعار غامضة تتغيّر"),
            },
            {
              label: t("العربون والدفع"),
              icon: CreditCard,
              us: t("عربون مباشر للمصوّرة مع إيصال محفوظ في الحجز"),
              them: t("تحويل بنكي عشوائي بدون ضمان أو إيصال رسمي"),
            },
            {
              label: t("العقود الرقمية"),
              icon: FileSignature,
              us: t("عقد رقمي يحدّد التفاصيل"),
              them: t("لا عقد — مجرد اتفاق شفهي قابل للنسيان"),
            },
            {
              label: t("حماية الطرفين"),
              icon: Shield,
              us: t("سياسة عربون معلنة توافقين عليها قبل الدفع"),
              them: t("لا حماية إذا تخلف أحد الطرفين في اللحظة الأخيرة"),
            },
            {
              label: t("التقييمات"),
              icon: Star,
              us: t("تقييمات فقط من عرائس أكملن الحجز"),
              them: t("تعليقات عامة لا يمكن التحقق من صاحبها"),
            },
            {
              label: t("تنظيم العمل"),
              icon: Clock,
              us: t("لوحة تحكم كاملة لتتبّع الحجوزات والدفعات"),
              them: t("محادثات مبعثرة تضيع بين مئات الرسائل"),
            },
          ].map((row, i) => (
            <div
              key={row.label}
              className={`grid grid-cols-3 items-stretch text-sm ${i % 2 === 0 ? "bg-card" : "bg-muted/20"} ${i < 6 ? "border-b" : ""}`}
            >
              <div className="flex items-center gap-2 border-e px-4 py-4 font-medium text-foreground">
                <row.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="hidden sm:inline">{tx(row.label)}</span>
                <span className="sm:hidden">{row.label.split(" ").slice(0, 2).join(" ")}</span>
              </div>
              <div className="flex items-start gap-2 border-e px-4 py-4 text-foreground/90">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{tx(row.us)}</span>
              </div>
              <div className="flex items-start gap-2 px-4 py-4 text-muted-foreground">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span>{tx(row.them)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {[
            { icon: HeartHandshake, title: t("ثقة موثّقة"), body: t("كل حجز مُسجّل، وكل إيصال محفوظ، وكل اتفاق مكتوب في الحجز.") },
            { icon: Smartphone, title: t("تجربة موحّدة"), body: t("لا حاجة للتنقّل بين تطبيقات — كل شيء من البحث حتى التسليم في مكان واحد.") },
            { icon: Ban, title: t("لا مضايقات"), body: t("رقمكِ لا يظهر للعموم، وكل طلب يصلكِ بتفاصيله كاملة.") },
          ].map((card) => (
            <div key={card.title} className="flex gap-5 sm:block">
              <DoorIcon icon={card.icon} className="sm:mb-4" />
              <div>
                <h4 className="font-serif text-xl text-foreground">{tx(card.title)}</h4>
                <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{tx(card.body)}</p>
              </div>
            </div>
          ))}
        </div>
        </div>
      </section>

      {/* Trust footer */}
      <section className="container-editorial py-12 sm:py-16">
        <div className="border-t border-border pt-10">
          <div className="flex items-start gap-5 sm:gap-8">
            <DoorIcon icon={ShieldCheck} />
            <div>
              <h3 className="font-serif text-2xl text-foreground">{t("حماية للطرفين")}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                {t("أسعار مكتوبة، تقويم لا يقبل الحجز المزدوج، سياسة عربون معلنة، إيصالات محفوظة، وتقييمات فقط من عرائس أتممن الحجز.")}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/" className="text-sm font-semibold text-primary hover:underline">{t("الصفحة الرئيسية")}</Link>
                <span className="text-muted-foreground">·</span>
                <Link to="/pricing" className="text-sm font-semibold text-primary hover:underline">{t("الاشتراك للمصوّرات")}</Link>
                <span className="text-muted-foreground">·</span>
                <Link to="/search" className="text-sm font-semibold text-primary hover:underline">{t("تصفّحي المصوّرات")}</Link>
                <span className="text-muted-foreground">·</span>
                <a href="/blog" className="text-sm font-semibold text-primary hover:underline">{t("المدوّنة")}</a>
                <span className="text-muted-foreground">·</span>
                <a href="/wedding-photographer/amman" className="text-sm font-semibold text-primary hover:underline">{t("مصورة أعراس في عمّان")}</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <OpenDoor title={t("ليومٍ لا يتكرّر.")}>
        <div className="flex flex-wrap gap-3">
          <Link to="/search" className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-charcoal transition hover:opacity-90 active:scale-[0.98]">
            {t("ابحثي عن مصوّرة")} <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link to="/photographers/join" className="inline-flex items-center rounded-full border border-ivory/40 px-7 py-3.5 text-ivory transition hover:bg-ivory/10">
            {t("سجّلي كمصوّرة")}
          </Link>
        </div>
      </OpenDoor>
      <Footer />
    </div>
  );
}