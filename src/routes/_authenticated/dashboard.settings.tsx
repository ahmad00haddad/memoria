import { SwitchTrack } from "@/components/ui/switch-track";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAutosave, AutosaveChip } from "@/hooks/use-autosave";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDialogFocus } from "@/hooks/use-dialog-focus";
import { useServerFn } from "@tanstack/react-start";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Eye, Lock, RotateCcw, Check, ChevronDown, Languages, Palette, Type, LayoutGrid, ListOrdered, Megaphone, Wand2, Smartphone, X, Info, CalendarDays, Wallet, Users } from "lucide-react";
import { Header } from "@/components/site/Header";
import { BackToDashboard } from "@/components/site/BackToDashboard";
import { Footer } from "@/components/site/Footer";
import { PageLoader } from "@/components/ui/loading";
import { supabase } from "@/integrations/supabase/client";
import { g, useGender } from "@/hooks/use-gender";
import { t as tr, tx } from "@/i18n";
import {
  ACCENTS, ANNOUNCE_MAX, APPROVAL_HOURS, BUFFER_MINUTES, NOTICE_DAYS, DEFAULT_PAGE_SETTINGS, FONTS, GALLERY_COUNTS, HERO_TONES, LAYOUTS, MODES, QUOTE_MAX, RADII, THEMES,
  paletteVars, resolveMode, sanitizePageSettings, suggestFromImage, type PageSettings,
} from "@/lib/page-settings";
import { savePageSettings } from "@/lib/page-settings.functions";
import { updateRefundPolicy } from "@/lib/cancellation.functions";
import { deleteMyAccount } from "@/lib/account.functions";
import { signOut } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({ component: SettingsPage });

type Owner = { username: string; cover_url: string | null; avatar_url: string | null; whatsapp: string | null; photos: number; reviews: number; notes: boolean };

type Biz = { policy: "none" | "partial" | "full"; percent: string; team: "" | "female" | "male" | "mixed" };
const DEFAULT_BIZ: Biz = { policy: "none", percent: "50", team: "" };

function SettingsPage() {
  useGender();
  const nav = useNavigate();
  const saveFn = useServerFn(savePageSettings);
  const refundFn = useServerFn(updateRefundPolicy);
  const deleteFn = useServerFn(deleteMyAccount);
  const [delText, setDelText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allThemes, setAllThemes] = useState(false);
  const [tab, setTab] = useState<"page" | "work">(() => { try { return (sessionStorage.getItem("memoria-settings-tab") as any) || "page"; } catch { return "page"; } });
  useEffect(() => { try { sessionStorage.setItem("memoria-settings-tab", tab); } catch { /* ignore */ } }, [tab]);
  const [owner, setOwner] = useState<Owner | null>(null);
  const [saved, setSaved] = useState<PageSettings>(DEFAULT_PAGE_SETTINGS);
  const [s, setS] = useState<PageSettings>(DEFAULT_PAGE_SETTINGS);
  // تُحفظ في أعمدة الملف (لا في page_settings) لأن السيرفر والبحث يعتمدان عليها
  const [biz, setBiz] = useState<Biz>(DEFAULT_BIZ);
  const [savedBiz, setSavedBiz] = useState<Biz>(DEFAULT_BIZ);
  const [matching, setMatching] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const previewBox = useDialogFocus(mobilePreview, () => setMobilePreview(false));

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const uid = session?.user.id;
      if (!uid) return nav({ to: "/login" });
      const [{ data }, { data: priv }, { count: reviews }] = await Promise.all([
        (supabase as any).from("profiles").select("username,page_settings,cover_url,avatar_url,portfolio_urls,booking_notes,deposit_refund_policy,deposit_refund_percent,team_gender").eq("id", uid).maybeSingle(),
        (supabase as any).from("photographer_private").select("whatsapp").eq("user_id", uid).maybeSingle(),
        (supabase as any).from("reviews").select("id", { count: "exact", head: true }).eq("photographer_id", uid).eq("is_published", true),
      ]);
      const clean = sanitizePageSettings(data?.page_settings);
      setOwner({
        username: data?.username ?? "",
        cover_url: data?.cover_url ?? null,
        avatar_url: data?.avatar_url ?? null,
        whatsapp: priv?.whatsapp ?? null,
        photos: data?.portfolio_urls?.length ?? 0,
        reviews: reviews ?? 0,
        notes: !!data?.booking_notes,
      });
      setSaved(clean);
      setS(clean);
      const b: Biz = {
        policy: (["none", "partial", "full"].includes(data?.deposit_refund_policy) ? data.deposit_refund_policy : "none") as Biz["policy"],
        percent: String(data?.deposit_refund_percent ?? 50),
        team: (["female", "male", "mixed"].includes(data?.team_gender) ? data.team_gender : "") as Biz["team"],
      };
      setBiz(b);
      setSavedBiz(b);
      setLoading(false);
    })();
  }, []);

  const bizDirty = JSON.stringify(biz) !== JSON.stringify(savedBiz);
  const dirty = useMemo(() => JSON.stringify(s) !== JSON.stringify(saved), [s, saved]) || bizDirty;
  const autosave = useAutosave({ dirty, save: () => save(), version: JSON.stringify([s, biz]) });
  const set = <K extends keyof PageSettings>(k: K, v: PageSettings[K]) => setS((x) => ({ ...x, [k]: v }));

  const sRef = useRef(s);
  sRef.current = s;

  // حفظ تلقائي بعد توقّف التعديل (لا زر «حفظ»)
  const save = async () => {
    setSaving(true);
    const sent = s;
    try {
      if (bizDirty) {
        if (biz.policy !== savedBiz.policy || biz.percent !== savedBiz.percent) {
          await refundFn({ data: { policy: biz.policy, percent: biz.policy === "partial" ? Number(biz.percent) : null } });
        }
        if (biz.team !== savedBiz.team) {
          const { data: { session } } = await supabase.auth.getSession();
          const { error } = await (supabase as any).from("profiles").update({ team_gender: biz.team || null }).eq("id", session?.user.id);
          if (error) throw error;
        }
        setSavedBiz(biz);
      }
      const res = await saveFn({ data: { settings: sent } });
      setSaved(res.settings);
      // لا نمسح ما عدّلته أثناء الحفظ
      if (JSON.stringify(sRef.current) === JSON.stringify(sent)) setS(res.settings);
    } catch (e: any) {
      console.error("[settings] autosave", e?.message);
      throw e;
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    if (!confirm(g(tr("إرجاع كل الإعدادات للوضع الافتراضي؟ (لن يُحفظ حتى تضغطي حفظ)"), tr("إرجاع كل الإعدادات للوضع الافتراضي؟ (لن يُحفظ حتى تضغط حفظ)")))) return;
    setS(DEFAULT_PAGE_SETTINGS);
  };

  const matchCover = async () => {
    const src = owner?.cover_url || owner?.avatar_url;
    if (!src) return;
    setMatching(true);
    const sug = await suggestFromImage(src);
    setMatching(false);
    if (!sug) { toast.error(tr("تعذّر قراءة ألوان الصورة")); return; }
    setS((x) => ({ ...x, theme: sug.theme, accent: sug.accent, mode: "theme" }));
    toast.success(tr("اخترنا {0} بلمسة {1} لتناسب صورة غلافك", [tx(THEMES[sug.theme].label), sug.accent === "theme" ? "" : tx(ACCENTS[sug.accent].label)]));
  };

  if (loading || !owner) return <PageLoader />;

  // تنبيهات ذكية: إعداد لن يظهر كما تتوقّع المصوّرة
  const warnGallery = s.show_gallery && owner.photos > 0 && owner.photos < s.gallery_count
    ? tr("لديك {0} صور فقط، ستظهر كلها", [owner.photos]) : s.show_gallery && owner.photos === 0 ? tr("لم تضيفي صوراً للمعرض بعد") : "";
  const warnReviews = s.show_reviews && owner.reviews === 0 ? tr("سيظهر القسم بعد أول تقييم") : "";
  const warnNotes = s.show_booking_notes && !owner.notes ? tr("لا توجد ملاحظات حجز مكتوبة في ملفك") : "";

  const previewSrc = owner.username ? `/photographers/${owner.username}?embed=1` : "";

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="container-editorial py-6 sm:py-10 pb-32">
        <BackToDashboard />
        <div className="mt-2 mb-5 sm:mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-serif text-4xl">{tr("إعدادات صفحتك")}</h1>
            <p className="hidden sm:block text-sm text-muted-foreground mt-2 max-w-xl">
              {g(tr("كل تغيير يظهر فوراً في المعاينة ولا يُنشر حتى تضغطي حفظ. الألوان مضبوطة لتبقى النصوص واضحة دائماً."), tr("كل تغيير يظهر فوراً في المعاينة ولا يُنشر حتى تضغط حفظ. الألوان مضبوطة لتبقى النصوص واضحة دائماً."))}
            </p>
          </div>
          {owner.username && (
            <a href={`/photographers/${owner.username}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm border border-border px-4 py-2 rounded-full hover:bg-secondary">
              <Eye className="h-4 w-4" /> {tr("فتح صفحتي")}
            </a>
          )}
        </div>

        <div className="gap-8 lg:flex lg:items-start">
          <div className="space-y-5 min-w-0 flex-1">
            {/* شاشتان قصيرتان بدل صفحة طويلة: شكل الصفحة / إعدادات العمل */}
            <div role="tablist" className="sticky top-12 z-20 -mx-4 flex gap-2 bg-background/95 px-4 py-2 backdrop-blur sm:static sm:mx-0 sm:px-0 sm:bg-transparent">
              {([["page", tr("صفحتي")], ["work", tr("عملي")]] as const).map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={`elastic-press relative min-h-10 flex-1 rounded-full border px-4 text-sm transition-colors sm:flex-none ${tab === k ? "border-transparent text-foreground" : "border-border text-muted-foreground"}`}>
                  {tab === k && <motion.span layoutId="settings-tab-pill" transition={{ type: "spring", stiffness: 520, damping: 24 }} className="absolute -inset-px rounded-full border border-gold bg-gold/10" />}
                  <span className="relative">{label}</span>
                </button>
              ))}
            </div>
            {tab === "page" && (<>
            <Block icon={<Palette />} title={tr("الألوان")}>
              {(owner.cover_url || owner.avatar_url) && (
                <button type="button" onClick={matchCover} disabled={matching}
                  className="mb-4 flex w-full items-center gap-3 rounded-xl border border-dashed border-gold/50 p-3 text-start hover:bg-secondary disabled:opacity-60">
                  <img src={owner.cover_url || owner.avatar_url!} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-medium"><Wand2 className="h-4 w-4 text-gold" /> {matching ? tr("نقرأ ألوان الصورة…") : tr("طابقي ألوان صورة غلافك")}</span>
                    <span className="block text-xs text-muted-foreground">{tr("نختار اللوحة واللمسة الأقرب لصورتك")}</span>
                  </span>
                </button>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2">
                {(Object.keys(THEMES) as PageSettings["theme"][]).filter((k, i) => allThemes || i < 4 || k === s.theme).map((k) => (
                  <ThemeSwatch key={k} k={k} s={s} on={s.theme === k} onPick={() => setS((x) => ({ ...x, theme: k, accent: "theme", mode: x.mode === "auto" ? "auto" : "theme" }))} />
                ))}
              </div>
              {!allThemes && Object.keys(THEMES).length > 4 && (
                <button type="button" onClick={() => setAllThemes(true)} className="mt-2 min-h-10 text-sm text-gold">
                  {tr("ألوان أخرى ({0})", [Object.keys(THEMES).length - 4])}
                </button>
              )}

              {/* تخصيص دقيق: مطوي حتى لا تزدحم الصفحة بالخيارات */}
              <details className="mt-4 rounded-xl border border-border p-3">
                <summary className="cursor-pointer text-sm">{tr("تخصيص متقدم")}{" "}<span className="text-xs text-muted-foreground">{tr("(اختياري)")}</span></summary>
              <Label className="mt-4">{tr("لون اللمسة")}</Label>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                <AccentDot label={tr("حسب اللوحة")} on={s.accent === "theme"} onPick={() => set("accent", "theme")} />
                {(Object.keys(ACCENTS) as (keyof typeof ACCENTS)[]).map((k) => (
                  <AccentDot key={k} color={`oklch(${ACCENTS[k].l} ${ACCENTS[k].c} ${ACCENTS[k].h})`} label={tx(ACCENTS[k].label)} on={s.accent === k} onPick={() => set("accent", k)} />
                ))}
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <div>
                  <Label>{tr("الوضع")}</Label>
                  <Choices value={s.mode} onChange={(v) => set("mode", v)}
                    options={[{ value: "theme", label: tr("كما في اللوحة") }, ...(Object.keys(MODES) as (keyof typeof MODES)[]).map((k) => ({ value: k, label: tx(MODES[k]) }))]} />
                </div>
                <div>
                  <Label>{tr("الغلاف العلوي")}</Label>
                  <Choices value={s.hero_tone} onChange={(v) => set("hero_tone", v)}
                    options={(Object.keys(HERO_TONES) as (keyof typeof HERO_TONES)[]).map((k) => ({ value: k, label: tx(HERO_TONES[k]) }))} />
                </div>
                <div>
                  <Label>{tr("زوايا البطاقات والأزرار")}</Label>
                  <Choices value={s.radius} onChange={(v) => set("radius", v)}
                    options={(Object.keys(RADII) as (keyof typeof RADII)[]).map((k) => ({ value: k, label: tx(RADII[k].label) }))} />
                </div>
              </div>
              </details>
            </Block>

            <Block icon={<Type />} title={tr("الخطوط")} hint={tr("كل خيار زوج متناسق: خط للعناوين وخط للنص، بالعربية والإنجليزية.")}>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-2">
                {(Object.keys(FONTS) as PageSettings["font"][]).map((k) => {
                  const f = FONTS[k];
                  const on = s.font === k;
                  return (
                    <button key={k} type="button" onClick={() => set("font", k)} aria-pressed={on}
                      className={`relative rounded-xl border p-4 text-start transition ${on ? "border-gold ring-2 ring-gold/40" : "border-border hover:border-gold/40"}`}>
                      <div dir="rtl" className="text-2xl leading-tight" style={{ fontFamily: f.arD, fontWeight: f.arDw }}>{f.sample}</div>
                      <div dir="ltr" className="mt-1 text-lg leading-tight text-start" style={{ fontFamily: f.enD, fontWeight: f.enDw }}>An evening to remember</div>
                      <div className="mt-2 text-xs text-muted-foreground" style={{ fontFamily: f.arB }}>{tx(f.label)}</div>
                      {on && <Check className="absolute top-2 end-2 h-4 w-4 text-gold" />}
                    </button>
                  );
                })}
              </div>
            </Block>

            <Block icon={<LayoutGrid />} title={tr("معرض الأعمال")}>
              <Label>{tr("طريقة العرض")}</Label>
              <Choices value={s.gallery_layout} onChange={(v) => set("gallery_layout", v)}
                options={(Object.keys(LAYOUTS) as (keyof typeof LAYOUTS)[]).map((k) => ({ value: k, label: tx(LAYOUTS[k].label) }))} />
              <Label className="mt-4">{tr("عدد الصور الظاهرة")}</Label>
              <Choices value={String(s.gallery_count)} onChange={(v) => set("gallery_count", Number(v) as PageSettings["gallery_count"])}
                options={GALLERY_COUNTS.map((n) => ({ value: String(n), label: String(n) }))} />
              {warnGallery && <Note>{warnGallery}</Note>}
            </Block>

            <Block icon={<ListOrdered />} title={tr("الأقسام")} hint={tr("الباقات وزر الحجز ثابتان دائماً حتى تستطيع العرائس الحجز.")}>
              <Label>{tr("الترتيب بعد الغلاف")}</Label>
              <Choices value={s.section_order} onChange={(v) => set("section_order", v)}
                options={[{ value: "packages_first", label: tr("الباقات أولاً") }, { value: "gallery_first", label: tr("الأعمال أولاً") }]} />
              <div className="mt-4 divide-y divide-border rounded-xl border border-border">
                <LockedRow label={tr("الباقات والأسعار")} />
                <LockedRow label={tr("نموذج الحجز")} />
                <Toggle label={tr("معرض الأعمال")} on={s.show_gallery} set={(v) => set("show_gallery", v)} />
                <Toggle label={tr("آراء العملاء")} hint={warnReviews} on={s.show_reviews} set={(v) => set("show_reviews", v)} />
                <Toggle label={tr("أرقام الغلاف (التقييم، الموقع، الباقات)")} on={s.show_stats} set={(v) => set("show_stats", v)} />
                <Toggle label={tr("شارات الثقة")} on={s.show_trust_badges} set={(v) => set("show_trust_badges", v)} />
                <Toggle label={tr("ملاحظات الحجز")} hint={warnNotes} on={s.show_booking_notes} set={(v) => set("show_booking_notes", v)} />
              </div>
            </Block>
            </>)}

            {tab === "work" && (<>
            <Block icon={<CalendarDays />} title={tr("الحجوزات في اليوم")} hint={g(tr("كم حجزاً تستقبلين من صفحتك في اليوم الواحد؟"), tr("كم حجزاً تستقبل من صفحتك في اليوم الواحد؟"))}>
              <Choices value={s.bookings_per_day} onChange={(v) => set("bookings_per_day", v)}
                options={[{ value: "one", label: tr("حجز واحد في اليوم") }, { value: "multi", label: tr("أكثر من حجز إذا اتّسع الوقت") }]} />
              {s.bookings_per_day === "multi" && (
                <Note>{g(tr("تنبيه: تنسيق أكثر من حجز في اليوم نفسه مسؤوليتكِ أنتِ. سيظهر للعروس أن لديكِ حجزاً آخر في ذلك اليوم، وسنطلب منها التواصل معكِ والتأكد من وقتكِ قبل دفع العربون."), tr("تنبيه: تنسيق أكثر من حجز في اليوم نفسه مسؤوليتك أنت. سيظهر للعروس أن لديك حجزاً آخر في ذلك اليوم، وسنطلب منها التواصل معك والتأكد من وقتك قبل دفع العربون."))}</Note>
              )}
            </Block>

            <Block icon={<CalendarDays />} title={tr("مهلة ردّك على الطلب")} hint={g(tr("بعد هذه المهلة يُلغى الطلب تلقائياً ويُفتح التاريخ من جديد. تظهر المدة للعروس عند الطلب."), tr("بعد هذه المهلة يُلغى الطلب تلقائياً ويُفتح التاريخ من جديد. تظهر المدة للعروس عند الطلب."))}>
              <Choices value={String(s.approval_hours)} onChange={(v) => set("approval_hours", Number(v) as PageSettings["approval_hours"])}
                options={APPROVAL_HOURS.map((h) => ({ value: String(h), label: tr("{0} ساعة", [h]) }))} />
            </Block>

            <Block icon={<CalendarDays />} title={tr("أقل مهلة قبل المناسبة")} hint={g(tr("لا تستقبلين طلباً لمناسبة أقرب من هذه المدة. «بلا حد» يقبل أي تاريخ متاح."), tr("لا تستقبل طلباً لمناسبة أقرب من هذه المدة. «بلا حد» يقبل أي تاريخ متاح."))}>
              <Choices value={String(s.min_notice_days)} onChange={(v) => set("min_notice_days", Number(v) as PageSettings["min_notice_days"])}
                options={NOTICE_DAYS.map((d) => ({ value: String(d), label: d === 0 ? tr("بلا حد") : d === 7 ? tr("أسبوع") : d === 14 ? tr("أسبوعان") : tr("{0} أيام", [d]) }))} />
            </Block>

            {s.bookings_per_day === "multi" && (
              <Block icon={<CalendarDays />} title={tr("فاصل بين الحجوزات في اليوم")} hint={g(tr("وقت راحة وتنقّل تتركينه بين حجزين في نفس اليوم؛ لا تُقبل طلبات تلتصق بحجز آخر."), tr("وقت راحة وتنقّل تتركه بين حجزين في نفس اليوم؛ لا تُقبل طلبات تلتصق بحجز آخر."))}>
                <Choices value={String(s.buffer_minutes)} onChange={(v) => set("buffer_minutes", Number(v) as PageSettings["buffer_minutes"])}
                  options={BUFFER_MINUTES.map((m) => ({ value: String(m), label: m === 0 ? tr("بلا فاصل") : tr("{0} دقيقة", [m]) }))} />
              </Block>
            )}

            <div data-tour="policy"><Block icon={<Wallet />} title={tr("العربون إذا ألغت العروس")} hint={tr("تظهر للعروس قبل أن تحوّل العربون، وتوافق عليها. العربون يُحوَّل لك مباشرة، والمنصّة لا تستلمه ولا تُرجعه.")}>
              <Choices value={biz.policy} onChange={(v) => setBiz((x) => ({ ...x, policy: v }))}
                options={[{ value: "none", label: tr("لا يُرجَع") }, { value: "partial", label: tr("يُرجَع جزء منه") }, { value: "full", label: tr("يُرجَع كاملاً") }]} />
              {biz.policy === "partial" && (
                <label className="mt-4 flex items-center gap-2 text-sm">
                  {tr("نسبة الإرجاع")}
                  <input type="number" inputMode="numeric" min={1} max={99} value={biz.percent}
                    onChange={(e) => setBiz((x) => ({ ...x, percent: String(Math.min(99, Math.max(1, Number(e.target.value) || 1))) }))}
                    className="w-20 rounded-md border border-border bg-background px-2 py-1.5 text-center" />
                  %
                </label>
              )}
              <Note>{g(tr("إذا ألغيتِ أنتِ الحجز بعد العربون، عليكِ إرجاعه كاملاً للعروس."), tr("إذا ألغيت أنت الحجز بعد العربون، عليك إرجاعه كاملاً للعروس."))}</Note>
            </Block></div>

            <Block icon={<Users />} title={tr("فريق التصوير")} hint={tr("يظهر في صفحتك، وتستطيع العرائس البحث به.")}>
              <Choices value={biz.team} onChange={(v) => setBiz((x) => ({ ...x, team: v }))}
                options={[{ value: "female", label: tr("نسائي بالكامل") }, { value: "male", label: tr("رجالي (للجاهات)") }, { value: "mixed", label: tr("مختلط") }, { value: "", label: tr("غير محدّد") }]} />
            </Block>
            </>)}

            {tab === "page" && (<>
            <Block icon={<Megaphone />} title={tr("نصوص قصيرة")} hint={g(tr("نص عادي فقط، بدون روابط. اتركيه فارغاً لاستخدام النص الافتراضي."), tr("نص عادي فقط، بدون روابط. اتركه فارغاً لاستخدام النص الافتراضي."))}>
              <TextField label={tr("عبارة بطاقة الغلاف")} placeholder={tr("«كل صورة قصة، وكل قصة تستحق الفخامة»")} value={s.hero_quote} max={QUOTE_MAX} onChange={(v) => set("hero_quote", v)} />
              <TextField className="mt-4" label={tr("شريط إعلان أعلى الصفحة")} placeholder={tr("مثال: مواعيد صيف 2027 متاحة الآن")} value={s.announcement} max={ANNOUNCE_MAX} onChange={(v) => set("announcement", v)} />
            </Block>

            <Block icon={<Languages />} title={tr("لغة الصفحة")} hint={tr("اللغة التي تفتح بها صفحتك لأول مرة. الزائرة تستطيع التبديل دائماً من الزر في الأعلى.")}>
              <Choices value={s.default_lang} onChange={(v) => set("default_lang", v)}
                options={[{ value: "auto", label: tr("تلقائي (حسب الزائرة)") }, { value: "ar", label: "العربية" }, { value: "en", label: "English" }]} />
            </Block>
            </>)}

            <div className="pt-2 text-center">
              <button type="button" onClick={reset} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <RotateCcw className="h-4 w-4" /> {tr("إرجاع الإعدادات الافتراضية")}
              </button>
              <p className="mt-3 text-xs text-muted-foreground">
                {tr("الصور والنبذة وبيانات الدفع تُعدَّل من")} <Link to="/dashboard/profile" className="underline">{tr("ملفي")}</Link>
              </p>
            </div>
          </div>

          {/* معاينة حيّة للصفحة الحقيقية */}
          <aside className="hidden lg:block w-[340px] shrink-0">
            <div className="sticky top-24">
              <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>{tr("معاينة حيّة")}</span>
                {dirty && <span className="text-gold">{tr("غير محفوظة")}</span>}
              </div>
              {previewSrc && <LivePreview src={previewSrc} settings={s} />}
            </div>
          </aside>
        </div>
      </section>

      {/* الجوال: زر معاينة عائم */}
      {previewSrc && (
        <button type="button" onClick={() => setMobilePreview(true)}
          className={`lg:hidden fixed end-4 z-40 inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-3 text-sm text-background shadow-lg ${dirty ? "bottom-24" : "bottom-24 md:bottom-6"}`}>
          <Smartphone className="h-4 w-4" /> {tr("معاينة")}
        </button>
      )}
      <AnimatePresence>
        {mobilePreview && previewSrc && (
          <motion.div ref={previewBox} role="dialog" aria-modal="true" aria-label={tr("معاينة حيّة")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="lg:hidden fixed inset-0 z-50 flex flex-col bg-background">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm">{tr("معاينة حيّة")}</span>
              <button type="button" onClick={() => setMobilePreview(false)} aria-label={tr("إغلاق")} className="grid h-9 w-9 place-items-center rounded-full hover:bg-secondary"><X className="h-5 w-5" /></button>
            </div>
            <LivePreview src={previewSrc} settings={s} fill onEscape={() => setMobilePreview(false)} />
            {/* ما بعد الإطار: يعيد التركيز لأول النافذة بدل الخروج منها */}
            <span tabIndex={0} data-focus-end onFocus={() => previewBox.current?.querySelector("button")?.focus()} />
          </motion.div>
        )}
      </AnimatePresence>

      <section className="container-editorial pb-24">
        <div className="max-w-xl rounded-2xl border border-border p-5">
          <h2 className="font-serif text-lg text-destructive">{tr("حذف الحساب")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{tr("تُخفى صفحتكِ ويُغلق دخولكِ. اكتبي «حذف» للتأكيد.")}</p>
          <div className="mt-3 flex gap-2">
            <input value={delText} onChange={(e) => setDelText(e.target.value)} aria-label={tr("تأكيد الحذف")} className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-sm" />
            <button type="button" disabled={delText.trim() !== "حذف" || deleting}
              onClick={async () => {
                setDeleting(true);
                try { await deleteFn({ data: { confirm: delText } }); await signOut(); }
                catch (e: any) { toast.error(String(e?.message ?? tr("تعذّر الحذف"))); setDeleting(false); }
              }}
              className="h-10 rounded-full bg-destructive px-4 text-sm text-destructive-foreground dark:text-charcoal disabled:opacity-40">{tr("حذف")}</button>
          </div>
        </div>
      </section>

      <AutosaveChip status={autosave.status} retry={autosave.retry} />
      <Footer />
    </div>
  );
}

/** الصفحة العامة الحقيقية داخل إطار، تستقبل الإعدادات غير المحفوظة عبر postMessage. */
function LivePreview({ src, settings, fill = false, onEscape }: { src: string; settings: PageSettings; fill?: boolean; onEscape?: () => void }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const send = () => ref.current?.contentWindow?.postMessage({ type: "memoria:page-settings", settings }, window.location.origin);
  useEffect(send, [settings]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.type === "memoria:preview-ready") send(); };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  });
  if (fill) return <iframe ref={ref} src={src} title="preview" className="w-full flex-1 border-0" onLoad={() => {
    send();
    // مفاتيح الإطار لا تصل لهذه الصفحة
    ref.current?.contentWindow?.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.defaultPrevented) onEscape?.(); });
  }} />;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card" style={{ width: 340, height: 640 }}>
      <iframe ref={ref} src={src} title="preview" onLoad={send}
        className="origin-top-left border-0 rtl:origin-top-right" style={{ width: 390, height: 735, transform: "scale(0.872)" }} />
    </div>
  );
}

/** عيّنة حقيقية من اللوحة: ورق، بطاقة، عنوان، لمسة — في الوضع الذي سيظهر. */
function ThemeSwatch({ k, s, on, onPick }: { k: PageSettings["theme"]; s: PageSettings; on: boolean; onPick: () => void }) {
  const t = THEMES[k];
  const probe = { ...s, theme: k, accent: on ? s.accent : "theme" } as PageSettings;
  const v = paletteVars(probe, resolveMode(probe, false));
  return (
    <button type="button" onClick={onPick} aria-pressed={on}
      className={`relative overflow-hidden rounded-xl border text-start transition ${on ? "border-gold ring-2 ring-gold/40" : "border-border hover:border-gold/40"}`}>
      <div className="p-2.5" style={{ background: v["--background"] }}>
        <div className="h-7 rounded-md" style={{ background: v["--charcoal"] }} />
        <div className="mt-2 rounded-md p-2" style={{ background: v["--card"], border: `1px solid ${v["--border"]}` }}>
          <div className="h-1.5 w-3/4 rounded-full" style={{ background: v["--foreground"] }} />
          <div className="mt-1.5 h-1.5 w-1/2 rounded-full" style={{ background: v["--muted-foreground"], opacity: 0.6 }} />
          <div className="mt-2 h-1.5 w-6 rounded-full" style={{ background: v["--gold"] }} />
        </div>
      </div>
      <div className="px-2.5 py-2 text-xs">{tx(t.label)}</div>
      {on && <Check className="absolute top-1.5 end-1.5 h-4 w-4 text-gold drop-shadow" />}
    </button>
  );
}

function AccentDot({ color, label, on, onPick }: { color?: string; label: string; on: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} title={label} aria-label={label}
      className={`grid h-9 min-w-9 place-items-center rounded-full border px-1 transition ${on ? "border-foreground" : "border-border hover:border-gold/50"}`}>
      {color ? <span className="h-6 w-6 rounded-full" style={{ background: color }} /> : <span className="px-2 text-xs">{label}</span>}
    </button>
  );
}

// على الهاتف: كل قسم مطوي بعنوانه وينفتح بالنقر. على الشاشات الكبيرة مفتوح دائماً.
function Block({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rise-in rounded-xl border border-border bg-card p-4 sm:p-5">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 text-start sm:pointer-events-none">
        <span className="grid h-[46px] w-[34px] shrink-0 place-items-center rounded-t-full bg-secondary pt-1.5 text-gold [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
        <h2 className="font-serif text-xl flex-1 sm:text-2xl">{title}</h2>
        <ChevronDown className={`sm:hidden h-4 w-4 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`${open ? "block rise-in" : "hidden"} sm:block`}>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mb-2 text-xs text-muted-foreground ${className}`}>{children}</div>;
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 flex items-center gap-1.5 text-xs text-gold"><Info className="h-3.5 w-3.5 shrink-0" /> {children}</p>;
}

function Choices<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition ${on ? "border-foreground bg-secondary text-foreground" : "border-border text-muted-foreground hover:border-gold/40"}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="text-sm">
        {label}
        {hint && <span className="block text-[11px] text-gold">{hint}</span>}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)}
        className="inline-flex shrink-0 rounded-full">
        <SwitchTrack on={on} className={on ? "bg-gold" : "bg-muted"} thumbClassName="bg-background shadow" />
      </button>
    </div>
  );
}

function LockedRow({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-muted-foreground">
      <span>{label}</span>
      <span className="inline-flex items-center gap-1 text-[11px]"><Lock className="h-3.5 w-3.5" /> {tr("ظاهر دائماً")}</span>
    </div>
  );
}

function TextField({ label, placeholder, value, max, onChange, className = "" }: { label: string; placeholder: string; value: string; max: number; onChange: (v: string) => void; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        {/* near the limit the counter turns gold, then red, and bumps on every key */}
        <span key={max - value.length <= 10 ? value.length : "far"} className={`tabular-nums transition-colors ${max - value.length <= 10 ? "elastic-bump font-medium " + (value.length >= max ? "text-destructive" : "text-gold") : ""}`}>{value.length}/{max}</span>
      </div>
      <input value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value.replace(/[\r\n]/g, ""))}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-gold/60 focus:outline-none" />
    </div>
  );
}
