import { getTourState, saveTourState } from "@/components/ClientTour";
import { jordanToday } from "@/lib/validation";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useIntro } from "@/lib/intro";
import { useServerFn } from "@tanstack/react-start";
import { listPublishedCities } from "@/lib/search.functions";
import { ArrowLeft, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/site/BrandLogo";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import heroImg from "@/assets/hero-bride.jpg";
import doorBride from "@/assets/door-bride.jpg";
import doorPhotographer from "@/assets/door-photographer.jpg";
import { DoorLink, LightSteps, LivingMark, OpenDoor } from "@/components/site/DoorScene";
import { RoomLight } from "@/components/site/RoomLight";
import { useAuthState } from "@/hooks/use-auth-state";
import { fadeUp, staggerContainer, viewportOnce } from "@/lib/animations";
import { ScrollReveal } from "@/components/ScrollReveal";
import { CountTo, DrawRule, RiseImg, useSeen, EASE_DRAW, EASE_OUT } from "@/components/site/Reveal";
import { t as tr, tx, locale } from "@/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: tr("هالِس: احجزي مصوّرة عرسكِ في الأردن") },
      { name: "description", content: tr("احجزي مصوّرة لعرسكِ أو مناسبتكِ في الأردن. سعر كل باقة مكتوب، والعربون تحوّلينه للمصوّرة مباشرة، والتقييمات لا تُكتب إلا بعد حجز مكتمل.") },
      { property: "og:title", content: tr("هالِس: احجزي مصوّرة عرسكِ في الأردن") },
      { property: "og:description", content: tr("احجزي مصوّرة مناسبتكِ بعد أن ترين أسعارها وأيامها المتاحة وتقييمات عرائس حجزن قبلكِ.") },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: tr("هالِس: احجزي مصوّرة عرسكِ في الأردن") },
      { name: "twitter:description", content: tr("اختاري مصوّرتكِ واعرفي أيامها المتاحة.") },
      { property: "og:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-halesse.png" },
      { name: "twitter:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-halesse.png" },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/" }],
  }),
  component: Landing,
});

// Only the first homepage render of a page load jumps to the top (not back/forward).
let landedOnce = false;

// ─── اختيار الدور عند أول زيارة ────────────────────────────────────────────
export const VISITOR_ROLE_KEY = "memoria_visitor_role";

function RoleGate({ onSelect }: { onSelect: (role: "client" | "photographer" | "guest") => void }) {
  return (
    <motion.div
      key="role-gate"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center p-6 sm:p-10"
    >
      {/* Logo */}
      <BrandLogo className="mb-10" />

      {/* Heading */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="text-center mb-10"
      >
        <h1 className="font-serif text-4xl sm:text-5xl mb-3">{tr("أهلاً بكِ")}</h1>
        <p className="text-muted-foreground text-base sm:text-lg max-w-md mx-auto">
          {tr("أخبرينا من أنتِ، ونفتح لكِ الصفحة المناسبة.")}
        </p>
      </motion.div>

      {/* Role cards */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.18, delayChildren: 0.25 } } }}
        className="grid sm:grid-cols-2 gap-4 w-full max-w-2xl"
      >
        {/* Client */}
        <motion.button
          variants={{ hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_OUT } } }}
          onClick={() => onSelect("client")}
          className="group flex flex-col items-start p-7 rounded-xl border border-border bg-card hover:border-gold/60 hover:bg-gold/5 hover:shadow-elegant transition text-start"
        >
          <motion.div className="text-4xl mb-4" variants={{ hidden: { scale: 0.6, opacity: 0 }, visible: { scale: [0.6, 1.25, 1], opacity: 1, transition: { duration: 0.9, delay: 0.35, ease: EASE_OUT } } }}>🌸</motion.div>
          <div className="font-serif text-2xl mb-2">{tr("عروس أو أهل الزفاف")}</div>
          <p className="text-sm text-muted-foreground leading-relaxed mb-6 flex-1">
            {tr("تصفّحي المصوّرات وأيامهن المتاحة، وأرسلي طلب الحجز من الصفحة نفسها.")}
          </p>
          <div className="inline-flex items-center gap-2 text-sm text-gold font-medium">
            {tr("ابحثي الآن")}{" "}<ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          </div>
        </motion.button>

        {/* Photographer */}
        <motion.button
          variants={{ hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_OUT } } }}
          onClick={() => onSelect("photographer")}
          className="group flex flex-col items-start p-7 rounded-xl border border-charcoal bg-charcoal text-ivory hover:opacity-95 hover:shadow-elegant transition text-start"
        >
          <motion.div className="text-4xl mb-4" variants={{ hidden: { scale: 0.6, opacity: 0 }, visible: { scale: [0.6, 1.25, 1], opacity: 1, transition: { duration: 0.9, delay: 0.35, ease: EASE_OUT } } }}>📷</motion.div>
          <div className="font-serif text-2xl mb-2">{tr("مصوّرة محترفة")}</div>
          <p className="text-sm text-ivory/70 leading-relaxed mb-6 flex-1">
            {tr("جهّزي ملفكِ وأسعاركِ وابدئي باستقبال الطلبات بدون بطاقة دفع. مجاناً حتى أول عربون تؤكّدينه، أو 90 يوماً كحد أقصى.")}
          </p>
          <div className="inline-flex items-center gap-2 text-sm text-gold font-medium">
            {tr("انضمّي مجاناً")}{" "}<ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          </div>
        </motion.button>
      </motion.div>

      {/* Skip */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        onClick={() => onSelect("guest")}
        className="mt-8 text-xs text-muted-foreground hover:text-foreground underline transition-colors"
      >
        {tr("تخطّي، سأتصفّح بنفسي")}
      </motion.button>
    </motion.div>
  );
}

function Landing() {
  const [featured, setFeatured] = useState<any[]>([]);
  const [featuredStatus, setFeaturedStatus] = useState<"loading" | "ok" | "error">("loading");
  // على الهاتف: تقييم واحد ظاهر والباقي خلف زر
  const [moreReviews, setMoreReviews] = useState(false);
  const [featuredReload, setFeaturedReload] = useState(0);
  // آراء العرائس: تقييمات منشورة حقيقية فقط؛ القسم يختفي إن لم توجد
  const [realReviews, setRealReviews] = useState<{ client_name: string; comment: string }[]>([]);
  useEffect(() => {
    (supabase as any).from("reviews").select("client_name, comment, rating")
      .eq("is_published", true).not("comment", "is", null).gte("rating", 4)
      .order("created_at", { ascending: false }).limit(3)
      .then(({ data }: any) => setRealReviews((data ?? []).filter((r: any) => r.comment?.trim().length >= 10)))
      .catch(() => {});
  }, []);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);
  const [showRoleGate, setShowRoleGate] = useState(false);
  const { loading: authLoading, authed, isPhotographer, userId } = useAuthState();
  const navigate = useNavigate();
  // The root AnimatePresence has initial={false}, which skips `initial` on first
  // load — so self-drawing lines start from state flipped after mount instead.
  const intro = useIntro();
  // starts drawn on return visits (no intro), otherwise flips after mount to draw
  const [archDrawn, setArchDrawn] = useState(!intro);
  useEffect(() => setArchDrawn(true), []);
  // A refresh restores the old scroll position, so the hero built off-screen. Start
  // the first homepage of each page load at the top (after the router's restore).
  useEffect(() => {
    if (landedOnce || !intro) return;
    landedOnce = true;
    const top = () => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    top();
    const raf = requestAnimationFrame(top);
    const t = window.setTimeout(top, 60);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(t); };
  }, []);
  useEffect(() => {
    let active = true;

    setFeaturedStatus("loading");
    supabase
      .from("profiles")
      .select("username,display_name,city,cover_url,avatar_url")
      .eq("is_published", true)
      .eq("is_featured", true)
      .not("is_demo", "is", true)
      .limit(4)
      .then(
        ({ data, error }) => {
          if (!active) return;
          if (error) {
            setFeaturedStatus("error");
            return;
          }
          setFeatured(data ?? []);
          setFeaturedStatus("ok");
        },
        () => {
          if (active) setFeaturedStatus("error");
        },
      );

    const loadTrialState = async () => {
      if (!active || !userId || !isPhotographer) {
        setTrialDaysLeft(null);
        return;
      }

      const { data: sub } = await supabase
        .from("subscriptions")
        .select("status,trial_ends_at,current_period_end")
        .eq("photographer_id", userId)
        .maybeSingle();

      if (!active) return;
      if (!sub) {
        setTrialDaysLeft(null);
        return;
      }

      const targetDate = sub.status === "trial" ? sub.trial_ends_at : sub.current_period_end;
      if (!targetDate) {
        setTrialDaysLeft(0);
        return;
      }

      setTrialDaysLeft(Math.max(0, Math.ceil((new Date(targetDate).getTime() - Date.now()) / 86400000)));
    };

    void loadTrialState();

    return () => {
      active = false;
    };
  }, [isPhotographer, userId, featuredReload]);

  const [visitorRole, setVisitorRole] = useState<"client" | "photographer" | "guest" | null>(null);
  const [heroDate, setHeroDate] = useState("");
  const [heroCity, setHeroCity] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const runCities = useServerFn(listPublishedCities);
  useEffect(() => { runCities({}).then((c: any) => setCities(c ?? [])).catch(() => {}); /* eslint-disable-next-line */ }, []);
  const [resume, setResume] = useState<{ label: string; city?: string; date?: string } | null>(null);
  useEffect(() => {
    try {
      const ls = JSON.parse(localStorage.getItem("memoria_last_search") || "null");
      if (ls && (ls.city || ls.date)) {
        const date = ls.date && ls.date >= jordanToday() ? ls.date : undefined;
        const label = [ls.city, date && new Date(date).toLocaleDateString(locale("ar-JO"), { day: "numeric", month: "long" })].filter(Boolean).join(" · ");
        if (label) setResume({ label, city: ls.city || undefined, date });
      }
    } catch { /* ignore */ }
  }, []);
  // الصفحة تبيع للمصوّرة أولاً؛ من اختارت «عروس» سابقاً ترى البحث
  const forBride = visitorRole === "client" && !isPhotographer;
  const goSearch = (city?: string, date?: string) => {
    const search: Record<string, string> = {};
    if (city) search.city = city;
    if (date) search.date = date;
    navigate({ to: "/search", search: search as any });
  };

  // ── Role gate: أظهر شاشة الاختيار عند أول زيارة لغير المسجّلين ──
  useEffect(() => {
    try {
      const r = localStorage.getItem(VISITOR_ROLE_KEY) as "client" | "photographer" | "guest" | null;
      setVisitorRole(r);
      // لا نعرض شاشة «من أنت؟» المنبثقة: كانت تظهر بعد ثوانٍ فوق محتوى بدأت الزائرة بقراءته.
      // الواجهة نفسها تخدم الطرفين (بحث للعروس + «مصوّرة؟ انضمي» للمصوّرة).
    } catch { /* ignore */ }
  }, [authLoading, authed]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("memoria-role-gate", { detail: showRoleGate }));
  }, [showRoleGate]);

  const handleRoleSelect = (role: "client" | "photographer" | "guest") => {
    try { localStorage.setItem(VISITOR_ROLE_KEY, role); } catch { /* ignore */ }
    setShowRoleGate(false);
    
    if (role === "photographer") {
      setTimeout(() => navigate({ to: "/photographers/join" }), 250);
    } else if (role === "client") {
      setTimeout(() => navigate({ to: "/search" }), 250);
    }
    // «سأستكشف بنفسي» = لا جولات تلقائية بعدها
    else saveTourState({ ...getTourState(), status: "skipped", completedAt: new Date().toISOString() });
  };

  return (
    <>
      <AnimatePresence>
        {showRoleGate && <RoleGate onSelect={handleRoleSelect} />}
      </AnimatePresence>
      <div className="min-h-screen bg-background">
        <Header />


      {/* Hero: the brand mark at room size, with the bride in its door and its light under the words */}
      <section className="relative overflow-hidden">
        <div className="container-editorial relative pt-8 lg:pt-10 pb-12 sm:pb-20">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="hidden sm:flex items-center gap-4 text-muted-foreground mb-10"
          >
            <span className="eyebrow">Halesse</span>
            <DrawRule onMount delay={0.3} duration={1.1} className="h-px flex-1 max-w-24 bg-gold/40" />
            <span className="text-xs">{tr("إربد · الأردن")}</span>
          </motion.div>

          <div className="grid gap-12 sm:gap-14 lg:grid-cols-12 items-end lg:items-start">
            <motion.div
              className="relative z-10 order-1 lg:col-span-7 space-y-6 sm:space-y-8 lg:pb-16"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              <motion.p variants={fadeUp} className="eyebrow">
                {forBride ? tr("منصّة حجز مصوّرات الأعراس في الأردن") : tr("لمصوّرات الأعراس في الأردن")}
              </motion.p>
              <motion.h1
                variants={fadeUp}
                className="font-serif text-[2.4rem] sm:text-7xl lg:text-[5.6rem] !leading-[1.25]"
              >
                {forBride ? tr("من أول بحث") : tr("رابط واحد")}
                <span className="block font-script text-gold mt-1 sm:mt-3 lg:text-[0.85em]">
                  {forBride ? tr("حتى تستلمي صوركِ") : tr("للحجز والعربون")}
                </span>
              </motion.h1>
              <motion.p variants={fadeUp} className="text-lg text-muted-foreground max-w-md leading-loose">
                {forBride
                  ? tr("اطّلعي على سعر كل باقة والأيام المتاحة قبل أي محادثة، وأرسلي طلب الحجز خلال دقائق.")
                  : tr("ضعيه في بايو إنستغرام: زبونتكِ ترى باقاتكِ وأيامكِ المتاحة، ترسل الطلب، وترفع إيصال العربون من المكان نفسه.")}
              </motion.p>
              {forBride && (
                <motion.form
                  variants={fadeUp}
                  onSubmit={(e) => { e.preventDefault(); goSearch(heroCity, heroDate); }}
                  className="flex max-w-xl flex-col gap-2 rounded-2xl border border-border bg-card/90 p-2 shadow-soft backdrop-blur sm:flex-row sm:items-center sm:rounded-full"
                >
                  <label className="flex flex-1 items-center gap-2 rounded-full px-4 py-2 focus-within:bg-secondary/60 focus-within:ring-2 focus-within:ring-ring">
                    <span className="text-xs text-muted-foreground shrink-0">{tr("المدينة")}</span>
                    <select value={heroCity} onChange={(e) => setHeroCity(e.target.value)} className="w-full bg-transparent text-sm text-foreground outline-none [&>option]:bg-background [&>option]:text-foreground">
                      <option value="">{tr("كل المدن")}</option>
                      {cities.map((c) => <option key={c} value={c}>{tx(c)}</option>)}
                    </select>
                  </label>
                  <span className="hidden h-6 w-px bg-border sm:block" />
                  <label className="flex flex-1 items-center gap-2 rounded-full px-4 py-2 focus-within:bg-secondary/60 focus-within:ring-2 focus-within:ring-ring">
                    <span className="text-xs text-muted-foreground shrink-0">{tr("تاريخ العرس")}</span>
                    <span className="relative flex-1">
                      {/* حقل التاريخ يعرض mm/dd/yyyy بلغة المتصفح؛ نخفيه بنص عربي حتى تختار العروس */}
                      {!heroDate && <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center text-sm text-muted-foreground rtl:ps-7">{tr("اختاري اليوم")}</span>}
                      <input type="date" value={heroDate} min={jordanToday()} onChange={(e) => setHeroDate(e.target.value)} aria-label={tr("تاريخ العرس")} className={`w-full bg-transparent text-sm outline-none ${heroDate ? "" : "text-transparent"}`} />
                    </span>
                  </label>
                  <button type="submit" className="group inline-flex items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3 text-sm text-ivory transition-all hover:gap-3 active:scale-[0.98] dark:bg-gold dark:text-charcoal">
                    {heroDate ? tr("المتاحات") : tr("ابحثي")} <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
                  </button>
                </motion.form>
              )}
              {resume && forBride && (
                <motion.div variants={fadeUp} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{tr("تابعي بحثك:")}</span>
                  <button onClick={() => goSearch(resume.city, resume.date)} className="rounded-full border border-dashed border-border px-3 py-1 hover:border-gold/50 hover:text-foreground">{tx(resume.label)}</button>
                </motion.div>
              )}
              <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-x-8 gap-y-4">
                {authLoading || authed ? (
                  <Link
                    to="/dashboard"
                    className={visitorRole === "client" ? "hidden" : "inline-flex items-center gap-2 bg-charcoal text-ivory px-7 py-3.5 rounded-full transition hover:opacity-90 active:scale-[0.98] dark:bg-gold dark:text-charcoal"}
                  >
                    {tr("لوحتي")}
                  </Link>
                ) : !forBride ? (
                  <>
                    <Link
                      to="/photographers/join"
                      className="inline-flex items-center gap-2 bg-charcoal text-ivory px-7 py-3.5 rounded-full transition hover:opacity-90 active:scale-[0.98] dark:bg-gold dark:text-charcoal"
                    >
                      {tr("أنشئي رابطكِ")} <ArrowLeft className="h-4 w-4" />
                    </Link>
                    <Link to="/photographers/$username" params={{ username: "layla-demo" }} className="text-sm border-b border-current/40 pb-1 hover:border-gold hover:text-gold transition-colors">
                      {tr("شاهدي مثالاً")}
                    </Link>
                    <Link to="/search" className="text-sm text-muted-foreground border-b border-current/40 pb-1 hover:border-gold hover:text-gold transition-colors">
                      {tr("عروس؟ ابحثي عن مصوّرة")}
                    </Link>
                  </>
                ) : null}
              </motion.div>
              {isPhotographer && trialDaysLeft !== null && (
                <motion.div variants={fadeUp} className="border-s-2 border-gold ps-4 py-1 text-sm text-foreground max-w-md">
                  {trialDaysLeft > 0
                    ? tr("متبقّي {0} يومًا من الفترة المجانية لحسابك.", [trialDaysLeft])
                    : tr("انتهت الفترة المجانية، ويجب تفعيل الاشتراك للاستمرار في استقبال الحجوزات.")}
                </motion.div>
              )}
              <motion.div variants={fadeUp} className="flex items-center gap-6 pt-2 text-sm text-muted-foreground flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                  {forBride ? tr("التقييم فقط لمن أكملت حجزها") : tr("بدون عمولة على حجوزاتكِ")}
                </div>
                <span className="hidden sm:block h-3 w-px bg-border" />
                <div className="hidden sm:block">{forBride ? tr("طلب الحجز من الصفحة مباشرة") : tr("مجاناً حتى أول عربون")}</div>
              </motion.div>
            </motion.div>

            <div className="order-2 lg:col-span-5 flex rtl:flex-row-reverse items-end gap-7 sm:gap-10 pt-16 sm:pt-20 lg:pt-12">
              <LivingMark drawn={archDrawn} className="w-[52%] max-w-[210px] shrink-0 sm:max-w-[250px] lg:max-w-[272px] ml-5 sm:ml-7">
                <motion.img
                  src={heroImg}
                  fetchPriority="high"
                  decoding="async"
                  alt={tr("عروس في إطلالة سينمائية")}
                  width={598}
                  height={1420}
                  initial={{ scale: 1.12 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 2.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full object-cover object-top will-change-transform"
                />
              </LivingMark>
              {/* the price stands in the light */}
              <motion.div variants={fadeUp} initial="hidden" animate="visible" className="relative pb-5 sm:pb-8 max-w-[170px]">
                <div className="text-xs text-muted-foreground">{tr("سعر فوري")}</div>
                <div className="mt-1 font-serif text-4xl tabular-nums">~<CountTo onMount locale="en" from={200} to={320} delay={1.1} duration={1.8} /> <span className="text-sm text-muted-foreground">{tr("د.أ")}</span></div>
                <div className="text-xs text-muted-foreground leading-relaxed mt-2">{tr("مثال: 4 ساعات تصوير و50 صورة معدّلة. كل مصوّرة تحدّد سعرها.")}</div>
              </motion.div>
            </div>
          </div>
        </div>
        <RoomLight opening={intro} aim="[data-mark]" />
      </section>

      {/* Role chooser */}
      {(!visitorRole || visitorRole === "guest" || isPhotographer) && (
        <ScrollReveal delay={0.05}>
        <motion.section
          className="container-editorial py-12 sm:py-16"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-4 lg:pt-16">
              <div className="eyebrow mb-3">{tr("ابدأ من هنا")}</div>
              <h2 className="font-serif text-4xl sm:text-5xl">{tr("من أنت؟")}</h2>
              <p className="mt-5 hidden sm:block text-muted-foreground leading-loose max-w-xs">
                {tr("العروس والمصوّرة تتابعان الحجز من المكان نفسه، من تصفّح المعرض حتى استلام الصور.")}
              </p>
            </div>
            <motion.div variants={fadeUp} className="grid grid-cols-2 items-start gap-5 sm:gap-10 lg:col-span-7 lg:col-start-6">
              <DoorLink
                to="/search"
                img={doorBride}
                eyebrow={tr("للعملاء")}
                title={tr("العروس وأهل الزفاف")}
                desc={tr("قارني بين المصوّرات واعرفي من المتاحة في تاريخ عرسكِ.")}
                cta={tr("ابحثي عن مصوّرة")}
              />
              <div className="lg:mt-16">
                {!authLoading && !isPhotographer ? (
                  <DoorLink
                    to="/photographers/join"
                    img={doorPhotographer}
                    eyebrow={tr("للمصوّرين")}
                    title={tr("مصوّرة محترفة")}
                    desc={tr("اكتبي باقاتكِ وأسعاركِ واربطي تقويم Google، فلا تصلكِ طلبات إلا على أيامكِ المتاحة.")}
                    cta={tr("انضمي إلى المنصة")}
                  />
                ) : (
                  <DoorLink
                    to="/dashboard"
                    img={doorPhotographer}
                    eyebrow={tr("للمصوّرين")}
                    title={tr("حسابك جاهز")}
                    desc={tr("الباقات والحجوزات والاشتراك تجدينها في لوحة التحكم.")}
                    cta={tr("افتحي لوحة التحكم")}
                  />
                )}
              </div>
            </motion.div>
          </div>
        </motion.section>
        </ScrollReveal>
      )}

      {/* How: steps on one thread of light, with a sticky heading */}
      <ScrollReveal delay={0.1}>
      <motion.section
        id="how"
        className="container-editorial py-12 sm:py-20 lg:py-28"
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
      >
        <div className="grid gap-6 sm:gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <div className="eyebrow mb-3">{tr("سير العمل")}</div>
              <h2 className="font-serif text-4xl sm:text-5xl !leading-[1.35] sm:mb-4">{tr("كيف يمشي الحجز")}<br /><span className="font-script text-gold">{tr("خطوة بخطوة")}</span></h2>
              <p className="hidden sm:block text-muted-foreground leading-loose max-w-xs">{tr("التفاصيل التي كانت تضيع بين رسائل الواتساب تُكتب الآن في الحجز نفسه.")}</p>
            </div>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <LightSteps
              steps={[
                { title: tr("نموذج واحد"), desc: tr("تكتب العروس المكان والوقت ونوع التصوير مرة واحدة، وتقرؤها المصوّرة جاهزة.") },
                { title: tr("تقويم متزامن"), desc: tr("الحجوزات تظهر في Google Calendar، والأيام المحجوزة تُغلق تلقائياً على صفحة المصوّرة.") },
                { title: tr("سعر فوري"), desc: tr("السعر يُحسب أمامكِ مع الإضافات وأجرة المسافة بالكيلومتر.") },
                { title: tr("إيصال العربون"), desc: tr("تحوّل العروس العربون للمصوّرة مباشرة وترفع الإيصال، والمصوّرة تؤكّد الاستلام.") },
              ]}
            />
          </div>
          <Link to="/guide" className="sm:hidden inline-flex items-center gap-1.5 justify-self-start text-sm text-gold">{tr("التفاصيل خطوة بخطوة")} <ArrowLeft className="h-4 w-4" /></Link>
        </div>
      </motion.section>
      </ScrollReveal>

      {/* Testimonials — one lead quote, two supporting, staggered */}
      {(visitorRole !== "photographer" && !isPhotographer) && realReviews.length > 0 && (
        <ScrollReveal delay={0.1}>
        <motion.section
          className="relative bg-charcoal text-ivory py-12 sm:py-20 lg:py-28 overflow-hidden"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
            <div className="container-editorial relative">
            <div className="eyebrow mb-3">{tr("من حجوزات مكتملة")}</div>
            <h2 className="font-serif text-4xl sm:text-5xl text-ivory mb-8 sm:mb-14">{tr("آراء العرائس")}</h2>
            <div className="grid gap-12 lg:grid-cols-12">
              <motion.figure variants={fadeUp} className="lg:col-span-7">
                <PhraseQuote
                  className="font-serif text-2xl sm:text-3xl leading-[1.7] text-ivory"
                  phrases={[realReviews[0].comment]}
                />
                <SignedName name={realReviews[0].client_name} />
              </motion.figure>
              {realReviews.length > 1 && (
                <div className="lg:col-span-4 lg:col-start-9">
                  <div className={`${moreReviews ? "" : "hidden"} sm:block space-y-10 lg:pt-24`}>
                    {realReviews.slice(1).map((r, i) => <Quote key={i} name={r.client_name} text={r.comment} />)}
                  </div>
                  {!moreReviews && (
                    <button type="button" onClick={() => setMoreReviews(true)} className="sm:hidden -mt-4 rounded-full border border-ivory/25 px-5 py-2.5 text-sm text-ivory/90">
                      {tr("عرض المزيد ({0})", [realReviews.length - 1])}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.section>
        </ScrollReveal>
      )}

      {(featuredStatus !== "ok" || featured.length > 0) && (visitorRole !== "photographer" && !isPhotographer) && (
        <ScrollReveal delay={0.1}>
        <motion.section
          className="container-editorial py-12 sm:py-20 lg:py-28"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          <div className="flex items-end justify-between gap-6 mb-8 sm:mb-12 flex-wrap">
            <div>
              <div className="eyebrow mb-3">{tr("مختارات هالِس")}</div>
              <h2 className="font-serif text-4xl sm:text-5xl">{tr("مصوّرات اخترناهنّ لكِ")}</h2>
            </div>
            <Link to="/search" className="group/all relative text-sm pb-1 hover:text-gold transition-colors">
              {tr("كل المصوّرات")}
              <DrawRule className="absolute inset-x-0 bottom-0 h-px bg-current/40 group-hover/all:bg-gold" duration={1} delay={0.3} />
            </Link>
          </div>
          {featuredStatus === "loading" && (
            <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`w-[70%] shrink-0 snap-start sm:w-auto ${i % 2 ? "lg:mt-16" : ""}`}>
                  <div className="aspect-[3/4] animate-pulse bg-muted rounded-xl" />
                  <div className="pt-4 space-y-2">
                    <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
                    <div className="h-3 w-1/3 animate-pulse rounded-md bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {featuredStatus === "error" && (
            <div className="mx-auto max-w-md border-y border-border py-10 text-center">
              <p className="text-sm text-muted-foreground">
                {tr("تعذّر تحميل قائمة المصوّرات الآن. تحقّقي من الاتصال وحاولي مجدداً.")}
              </p>
              <button
                onClick={() => setFeaturedReload((n) => n + 1)}
                className="mt-4 inline-flex items-center justify-center rounded-full bg-charcoal px-6 py-2.5 text-sm font-medium text-ivory transition hover:opacity-90 active:scale-[0.98] dark:bg-gold dark:text-charcoal"
              >
                {tr("إعادة المحاولة")}
              </button>
            </div>
          )}

          {featuredStatus === "ok" && (
          <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 sm:gap-x-6 sm:gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p, i) => (
              <motion.div key={p.username} variants={fadeUp} className={`w-[70%] shrink-0 snap-start sm:w-auto ${i % 2 ? "lg:mt-16" : ""}`}>
                <Link to="/photographers/$username" params={{ username: p.username }} className="group block">
                  <div className="aspect-[3/4] bg-gradient-royal overflow-hidden rounded-xl">
                    {p.cover_url && <RiseImg src={p.cover_url} alt={tx(p.display_name)} loading="lazy" delay={i * 0.12} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                  </div>
                  <div className="pt-4 flex items-baseline justify-between gap-3">
                    <div className="font-serif text-xl group-hover:text-gold transition-colors">{tx(p.display_name)}</div>
                    {p.city && <div className="text-xs text-muted-foreground">{tx(p.city)}</div>}
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
          )}
        </motion.section>
        </ScrollReveal>
      )}

      {!authLoading && !authed && (
        <OpenDoor title={tr("ليومٍ لا يتكرّر.")}>
          <Link
            to={forBride ? "/search" : "/photographers/join"}
            className="inline-flex items-center gap-2 halo rounded-full bg-gold px-7 py-3.5 text-charcoal transition hover:opacity-90 active:scale-[0.98]"
          >
            {forBride ? tr("ابحثي عن مصوّرة") : tr("أنشئي رابطكِ")} <ArrowLeft className="h-4 w-4" />
          </Link>
        </OpenDoor>
      )}

      <Footer />
      </div>
    </>
  );
}

function Quote({ name, text }: { name: string; text: string }) {
  return (
    <motion.figure variants={fadeUp} className="border-s border-ivory/15 ps-6">
      <blockquote className="text-sm leading-loose text-ivory/80">{tx(text)}</blockquote>
      <figcaption className="mt-4 font-script text-lg text-gold">{tx(name)}</figcaption>
    </motion.figure>
  );
}

// The short gold rule draws first, then the signature resolves beside it.
function SignedName({ name }: { name: string }) {
  const [ref, on] = useSeen<HTMLElement>(1);
  return (
    <figcaption ref={ref} className="mt-8 flex items-center gap-4">
      <motion.span
        aria-hidden
        className="h-px w-10 origin-right bg-gold"
        animate={{ scaleX: on ? 1 : 0 }}
        transition={{ duration: 0.9, ease: EASE_DRAW }}
      />
      <motion.span
        className="font-script text-2xl text-gold"
        animate={on ? { opacity: 1, x: 0, filter: "blur(0px)" } : { opacity: 0, x: 12, filter: "blur(4px)" }}
        transition={{ duration: 1, delay: 0.7, ease: EASE_OUT }}
      >
        {tx(name)}
      </motion.span>
    </figcaption>
  );
}

// A quote that arrives phrase by phrase as it scrolls into view.
function PhraseQuote({ phrases, className }: { phrases: string[]; className?: string }) {
  const [ref, on] = useSeen<HTMLQuoteElement>(0.4);
  return (
    <blockquote ref={ref} className={className}>
      {phrases.map((p, i) => (
        <motion.span
          key={i}
          className="inline"
          animate={on ? { opacity: 1, filter: "blur(0px)" } : { opacity: 0.08, filter: "blur(3px)" }}
          transition={{ duration: 1.1, delay: i * 0.45, ease: EASE_OUT }}
        >
          {tx(p)}{i < phrases.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </blockquote>
  );
}
