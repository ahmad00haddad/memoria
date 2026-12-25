import { DateDoor } from "@/components/DateDoor";
import { SwitchTrack } from "@/components/ui/switch-track";
import { friendlyError } from "@/lib/friendlyErrors";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { g } from "@/hooks/use-gender";
import { Lightbulb } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { PageLoader } from "@/components/ui/loading";
import { useEffect, useState } from "react";
import { Header } from "@/components/site/Header";
import { BackToDashboard } from "@/components/site/BackToDashboard";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, RefreshCw, Copy, Check, Download, Upload, RefreshCcw } from "lucide-react";
import { syncExternalIcal, getIcalStatus, type IcalStatus } from "@/lib/ical-sync.functions";
import { blockUnavailableDay } from "@/lib/calendar.functions";
import { useServerFn } from "@tanstack/react-start";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { ar } from "date-fns/locale";
import { format } from "date-fns";
import { MonthGrid } from "@/components/dashboard/MonthGrid";
import { GoogleConnectCard } from "@/components/dashboard/GoogleConnectCard";
import { hapticVibrate } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { locale } from "@/i18n";
import { t, tx } from "@/i18n";

export const Route = createFileRoute("/_authenticated/dashboard/calendar")({ component: CalendarPage });

let cachedCalendarData: {
  unavail: any[];
  bookings: any[];
  icalUrl: string;
  lastSync: string | null;
  autoSync: boolean;
  exportToken: string | null;
} | null = null;

function CalendarPage() {
  const nav = useNavigate();
  const [uid, setUid] = useState("");
  const [unavail, setUnavail] = useState<{ id: string; date: string; reason: string | null }[]>(cachedCalendarData?.unavail ?? []);
  const [bookings, setBookings] = useState<{ id?: string; event_date: string; start_time: string; end_time: string; status: string; client_name: string }[]>(cachedCalendarData?.bookings ?? []);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [weekday, setWeekday] = useState<string>("5"); // 5 = الجمعة
  const [weeks, setWeeks] = useState<number>(26); // ~6 أشهر
  const [recurringReason, setRecurringReason] = useState(t("عطلة أسبوعية"));
  const [loading, setLoading] = useState(!cachedCalendarData);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [icalUrl, setIcalUrl] = useState(cachedCalendarData?.icalUrl ?? "");
  const [lastSync, setLastSync] = useState<string | null>(cachedCalendarData?.lastSync ?? null);
  const [syncing, setSyncing] = useState(false);
  const [autoSync, setAutoSync] = useState(cachedCalendarData?.autoSync ?? false);
  const [exportToken, setExportToken] = useState<string | null>(cachedCalendarData?.exportToken ?? null);
  const [copied, setCopied] = useState(false);
  const runSync = useServerFn(syncExternalIcal);
  const fetchStatus = useServerFn(getIcalStatus);
  const [status, setStatus] = useState<IcalStatus | null>(null);
  useEffect(() => { fetchStatus().then(setStatus).catch(() => {}); }, []);

  const load = async (id: string) => {
    const [{ data: u }, { data: b }, { data: p }] = await Promise.all([
      supabase.from("photographer_unavailability").select("*").eq("photographer_id", id).order("date"),
      supabase.from("bookings").select("id,event_date,start_time,end_time,status,client_name").eq("photographer_id", id).is("deleted_at", null).not("phone_verified_at" as any, "is", null).order("event_date"),
      supabase.from("photographer_private").select("external_ical_url,external_ical_synced_at,external_ical_auto_sync,ical_token").eq("user_id", id).maybeSingle(),
    ]);
    const unavailList = (u ?? []) as any;
    const bookingsList = (b ?? []) as any;
    const ical = p?.external_ical_url ?? "";
    const sync = p?.external_ical_synced_at ?? null;
    const auto = !!(p as any)?.external_ical_auto_sync;
    const token = (p as any)?.ical_token ?? null;

    cachedCalendarData = {
      unavail: unavailList,
      bookings: bookingsList,
      icalUrl: ical,
      lastSync: sync,
      autoSync: auto,
      exportToken: token,
    };

    setUnavail(unavailList);
    setBookings(bookingsList);
    setIcalUrl(ical);
    setLastSync(sync);
    setAutoSync(auto);
    setExportToken(token);
  };

  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return nav({ to: "/login" });
        setUid(session.user.id);
        await load(session.user.id);
      } catch (error: any) {
        setLoadError(error?.message || t("تعذّر تحميل التقويم."));
      } finally {
        setLoading(false);
      }
    })();
  }, [nav]);

  const block = async () => {
    if (!date) return;
    try { await blockUnavailableDay({ data: { date, reason } }); } catch (e: any) { return toast.error(e?.message || t("تعذّر حجب اليوم")); }
    setDate(""); setReason(""); toast.success(t("حُجب اليوم — لن يظهر متاحاً للعرائس"));
    load(uid);
  };
  const unblock = async (id: string) => {
    const row = unavail.find((u) => u.id === id);
    setUnavail((l) => l.filter((u) => u.id !== id));
    const { error } = await supabase.from("photographer_unavailability").delete().eq("id", id);
    if (error) { load(uid); return toast.error(error.message); }
    if (row) {
      toast(t("فُتح يوم {0}", [new Date(row.date).toLocaleDateString(locale("ar-JO"), { day: "numeric", month: "long" })]), {
        action: { label: t("تراجع"), onClick: async () => { try { await blockUnavailableDay({ data: { date: row.date, reason: row.reason } }); } catch (e: any) { toast.error(e?.message || t("تعذّر حجب اليوم")); } load(uid); } },
      });
    }
    load(uid);
  };

  // نقرة على يوم: نافذة صغيرة بالخيارات (لا حجب بالخطأ من لمسة واحدة)
  const [daySel, setDaySel] = useState<{ date: string; blockedId?: string } | null>(null);
  const [dayReason, setDayReason] = useState("");
  const openDay = (d: string, blockedId?: string) => { hapticVibrate("light"); setDayReason(""); setDaySel({ date: d, blockedId }); };

  const toggleDay = async (d: string, blockedId?: string, why?: string) => {
    hapticVibrate("light");
    if (blockedId) return unblock(blockedId);
    const tmp = { id: `tmp-${d}`, date: d, reason: why || null };
    setUnavail((l) => [...l, tmp]);
    let data: { id: string | null } | null = null;
    try { data = await blockUnavailableDay({ data: { date: d, reason: why || null } }); }
    catch (e: any) { setUnavail((l) => l.filter((u) => u.id !== tmp.id)); return toast.error(e?.message || t("تعذّر حجب اليوم")); }
    toast(t("حُجب يوم {0} — لن يظهر للعرائس", [new Date(d).toLocaleDateString(locale("ar-JO"), { day: "numeric", month: "long" })]), {
      action: { label: t("تراجع"), onClick: async () => { if (data?.id) await supabase.from("photographer_unavailability").delete().eq("id", data.id); load(uid); } },
    });
    load(uid);
  };

  const blockRecurring = async () => {
    const wd = Number(weekday);
    const total = Math.max(1, Math.min(104, Number(weeks) || 26));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dates: string[] = [];
    // ابدئي من أول وقوع للأسبوع المختار ابتداءً من اليوم
    const start = new Date(today);
    const diff = (wd - start.getDay() + 7) % 7;
    start.setDate(start.getDate() + diff);
    for (let i = 0; i < total; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i * 7);
      dates.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
    }
    const existing = new Set(unavail.map((u) => u.date));
    const rows = dates.filter((d) => !existing.has(d)).map((d) => ({ photographer_id: uid, date: d, reason: recurringReason || t("عطلة أسبوعية") }));
    if (!rows.length) return toast.info(t("جميع هذه الأيام محجوبة مسبقاً"));
    const { error } = await supabase.from("photographer_unavailability").insert(rows);
    if (error) return toast.error(error.message);
    toast.success(t("تم حجب {0} يوماً", [rows.length]));
    load(uid);
  };

  const toggleAutoSync = async (val: boolean) => {
    setAutoSync(val);
    const { error } = await supabase.from("photographer_private").upsert({ user_id: uid, external_ical_url: icalUrl || null, external_ical_auto_sync: val }, { onConflict: "user_id" });
    if (error) { setAutoSync(!val); return toast.error(error.message); }
    toast.success(val ? t("تم تفعيل المزامنة التلقائية كل 30 دقيقة") : t("تم إيقاف المزامنة التلقائية"));
  };

  const exportUrl = exportToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/api/public/ical/${exportToken}` : "";
  const webcalUrl = exportUrl.replace(/^https?:/, "webcal:");
  const googleSubscribeUrl = exportUrl ? `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}` : "#";
  const outlookSubscribeUrl = exportUrl ? `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(exportUrl)}&name=${encodeURIComponent("Halesse")}` : "#";
  const copyExport = async () => {
    if (!exportUrl) return;
    try {
      await navigator.clipboard.writeText(exportUrl);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
      toast.success(t("تم نسخ الرابط"));
    } catch { toast.error(t("تعذّر النسخ")); }
  };

  // «ربط»: يحفظ الرابط ويفعّل المزامنة التلقائية ويزامن فوراً — نقرة واحدة بدل ثلاث.
  const connectGoogle = async () => {
    const url = icalUrl.trim();
    if (!url) return toast.error(g(t("ألصقي رابط iCal من Google أولاً"), t("ألصق رابط iCal من Google أولاً")));
    setSyncing(true);
    try {
      const { error } = await supabase.from("photographer_private").upsert({ user_id: uid, external_ical_url: url, external_ical_auto_sync: true }, { onConflict: "user_id" });
      if (error) throw error;
      setAutoSync(true);
      const r = await runSync();
      toast.success(t("تم الربط — {0} يوماً مشغولاً من Google", [r.blocked]));
      load(uid);
    } catch (e: any) {
      toast.error(e?.message || t("تعذّرت المزامنة"));
    } finally {
      setSyncing(false);
      fetchStatus().then(setStatus).catch(() => {});
    }
  };

  const disconnectGoogle = async () => {
    const { error } = await supabase.from("photographer_private").upsert({ user_id: uid, external_ical_url: null, external_ical_auto_sync: false, external_ical_synced_at: null }, { onConflict: "user_id" });
    if (error) return toast.error(error.message);
    await supabase.from("photographer_unavailability").delete().eq("photographer_id", uid).like("reason", "Google:%");
    setIcalUrl(""); setAutoSync(false); setStatus(null); setLastSync(null);
    toast.success(t("أُلغي الربط"));
    load(uid);
  };

  if (loading) return <PageLoader />;
  if (loadError) return <div className="min-h-screen grid place-items-center px-4 text-sm text-destructive">{friendlyError(loadError)}</div>;

  const upcoming = bookings.filter((b) => b.status !== "cancelled" && new Date(b.event_date) >= new Date(Date.now() - 86400000));

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="container-editorial py-12 max-w-3xl">
        <BackToDashboard />
        <div className="mt-2 mb-6 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-serif text-4xl">{t("التقويم")}</h1>
          {lastSync && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />{" "}{t("آخر مزامنة مع Google {0}", [new Date(lastSync).toLocaleString(locale("ar-JO"), { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })])}
            </span>
          )}
        </div>

        <div className="mb-8">
          <MonthGrid
            bookings={bookings}
            blocked={unavail}
            onToggle={openDay}
            onOpenBooking={(b) => b.id && nav({ to: "/dashboard/bookings/$id", params: { id: b.id } })}
          />
        </div>

        <details className="group rounded-xl border border-border bg-card mb-4">
          <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-serif text-lg">
            {t("حجب يوم مع سبب")}
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5">
          <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
            {g(t("للسفر أو ارتباط خارجي. السبب لكِ فقط ولا يظهر للعرائس."), t("للسفر أو ارتباط خارجي. السبب لك فقط ولا يظهر للعرائس."))}
          </p>
          <div className="flex flex-wrap gap-3 items-end">
            <Popover>
              <PopoverTrigger asChild>
                <button className={`flex items-center gap-2 border border-border rounded-md px-3 py-2 bg-background w-[240px] text-start ${!date && "text-muted-foreground"}`}>
                  <CalendarIcon className="h-4 w-4 opacity-50" />
                  {date ? format(new Date(date), "PPP", { locale: ar }) : <span>{t("اختر يوماً...")}</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date ? new Date(date) : undefined}
                  onSelect={(d) => setDate(d ? format(d, "yyyy-MM-dd") : "")}
                  locale={ar}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <input placeholder={t("السبب (اختياري)")} value={reason} onChange={(e) => setReason(e.target.value)} className="border border-border rounded-md px-3 py-2 bg-background flex-1 min-w-[200px]" />
            <button onClick={block} disabled={!date} className="bg-charcoal text-ivory dark:bg-gold dark:text-charcoal px-6 py-2 rounded-full hover:opacity-90 disabled:opacity-50 active:scale-95 transition-transform duration-200">{t("حجب")}</button>
          </div>
          </div>
        </details>

        <details className="group rounded-xl border border-border bg-card mb-4">
          <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-serif text-lg">
            <span>{t("مزامنة مع Google / Apple")}{" "}{autoSync && <span className="ms-2 rounded-full bg-gold/25 px-2 py-0.5 font-sans text-[11px] text-foreground">{t("تلقائية")}</span>}</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5">
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
            {g(t("اختاري الطريقة الأنسب لكِ. كل الخيارات تعمل مع Google Calendar و Apple Calendar و Outlook."), t("اختر الطريقة الأنسب لك. كل الخيارات تعمل مع Google Calendar و Apple Calendar و Outlook."))}
          </p>

          <div data-tour="google"><GoogleConnectCard onChanged={() => uid && load(uid)} /></div>
          <p className="mb-3 text-xs text-muted-foreground">{t("أو بدون تسجيل دخول (Apple / Outlook / رابط iCal):")}</p>

          {/* الخطوة ١: إظهار الحجوزات في تقويمها — اشتراك بنقرة واحدة */}
          <div className="rounded-xl border border-border p-5 mb-5 bg-background/50">
            <div className="flex items-center gap-2 mb-1">
              <Download className="h-5 w-5 text-gold" />
              <h3 className="font-serif text-lg">{t("1. إظهار حجوزاتي في تقويم الهاتف")}</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
              {g(t("نقرة واحدة واختاري تطبيقكِ. الحجوزات والأيام المحجوبة تظهر كتقويم «هالِس» منفصل للقراءة فقط."), t("نقرة واحدة واختر تطبيقك. الحجوزات والأيام المحجوبة تظهر كتقويم «هالِس» منفصل للقراءة فقط."))}
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <a href={googleSubscribeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-charcoal px-4 text-sm text-ivory hover:opacity-90 active:scale-95 transition dark:bg-gold dark:text-charcoal">
                Google Calendar
              </a>
              <a href={webcalUrl} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-secondary active:scale-95 transition">
                iPhone / Apple
              </a>
              <a href={outlookSubscribeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-secondary active:scale-95 transition">
                Outlook
              </a>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <button onClick={copyExport} className="inline-flex items-center gap-1.5 underline-offset-2 hover:underline">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t("تم النسخ") : t("نسخ الرابط يدوياً")}
              </button>
              <span>·</span>
              <span>{t("Google يحدّث التقاويم المشترَكة كل بضع ساعات، وiPhone كل ساعة تقريباً.")}</span>
            </div>
          </div>

          {/* الخطوة ٢: سحب المشاغل من Google لمنع الحجز في الأيام المشغولة */}
          <div className="rounded-xl border-2 border-gold/40 p-5 bg-gold/5">
            <div className="flex items-center gap-2 mb-1">
              <RefreshCcw className="h-5 w-5 text-gold" />
              <h3 className="font-serif text-lg">{t("2. منع الحجز في أيامي المشغولة على Google")}</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3 leading-relaxed">
              {g(t("نقرأ تقويم Google الخاص بكِ كل 30 دقيقة ونحجب الأيام التي فيها مواعيد، فلا تحجزها عروس بالخطأ. المواعيد المعلَّمة «متاح» في Google لا تُحجب."), t("نقرأ تقويم Google الخاص بك كل 30 دقيقة ونحجب الأيام التي فيها مواعيد، فلا تحجزها عروس بالخطأ. المواعيد المعلَّمة «متاح» في Google لا تُحجب."))}
            </p>
            <ol className="mb-3 space-y-1 text-xs text-muted-foreground list-decimal ps-5">
              <li>
                <a href="https://calendar.google.com/calendar/r/settings" target="_blank" rel="noopener noreferrer" className="text-gold underline">{g(t("افتحي إعدادات Google Calendar"), t("افتح إعدادات Google Calendar"))}</a>
                {" "}← {g(t("اختاري تقويمكِ من القائمة الجانبية"), t("اختر تقويمك من القائمة الجانبية"))}.
              </li>
              <li>{g(t("انزلي إلى «العنوان السرّي بتنسيق iCal» وانسخيه (ينتهي بـ basic.ics)."), t("انزل إلى «العنوان السرّي بتنسيق iCal» وانسخه (ينتهي بـ basic.ics)."))}</li>
              <li>{g(t("الصقيه هنا واضغطي «ربط»."), t("الصقه هنا واضغط «ربط»."))}</li>
            </ol>
            <div className="flex flex-wrap gap-2 items-center">
              <input value={icalUrl} onChange={(e) => setIcalUrl(e.target.value)} placeholder="https://calendar.google.com/calendar/ical/.../private-.../basic.ics" className="min-h-11 border border-border rounded-full px-4 bg-background flex-1 min-w-[240px] text-xs" dir="ltr" />
              <button onClick={connectGoogle} disabled={syncing || !icalUrl.trim()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-charcoal px-5 text-sm text-ivory disabled:opacity-60 active:scale-95 transition dark:bg-gold dark:text-charcoal">
                <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} /> {status?.ok || lastSync ? t("مزامنة الآن") : t("ربط")}
              </button>
            </div>
            {icalUrl.trim() && !/\/private-[^/]+\/basic\.ics/i.test(icalUrl) && /calendar\.google\.com/i.test(icalUrl) && (
              <p className="mt-2 text-xs text-foreground">{g(t("يبدو أن هذا العنوان العام وليس السرّي — العنوان السرّي يحتوي على «private-»."), t("يبدو أن هذا العنوان العام وليس السرّي — العنوان السرّي يحتوي على «private-»."))}</p>
            )}

            {/* حالة الربط */}
            {icalUrl.trim() && (status || lastSync) && (
              <div className={`mt-4 rounded-xl border p-3 text-sm ${status && !status.ok ? "border-destructive/40 bg-destructive/10" : "border-gold/40 bg-gold/25"}`}>
                {status && !status.ok ? (
                  <>
                    <div className="font-medium text-destructive">{t("فشلت آخر مزامنة")}</div>
                    <div className="text-xs text-destructive/90 mt-0.5">{tx(status.error)}</div>
                  </>
                ) : (
                  <>
                    <div className="font-medium text-foreground">{t("✓ مربوط ويعمل")}</div>
                    <div className="text-xs text-foreground mt-0.5">
                      {typeof status?.blocked === "number" && <>{t("{0} يوماً محجوباً من Google ·", [status.blocked])}{" "}</>}{t("آخر مزامنة {0}", [new Date(status?.at ?? lastSync!).toLocaleString(locale("ar-JO"), { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })])}
                    </div>
                  </>
                )}
                <label className="mt-3 flex items-center justify-between gap-3 text-xs">
                  <span>{t("المزامنة التلقائية كل 30 دقيقة")}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoSync}
                    aria-label={t("المزامنة التلقائية")}
                    onClick={() => toggleAutoSync(!autoSync)}
                    className="inline-flex shrink-0 rounded-full"
                  >
                    <SwitchTrack on={autoSync} className={autoSync ? "bg-gold" : "bg-secondary"} thumbClassName="bg-white shadow" />
                  </button>
                </label>
                <button onClick={disconnectGoogle} className="mt-2 text-xs text-muted-foreground underline-offset-2 hover:underline">{t("إلغاء الربط وفتح الأيام المستوردة")}</button>
              </div>
            )}
          </div>
          </div>
        </details>

        <details className="group rounded-xl border border-border bg-card mb-8">
          <summary className="flex cursor-pointer list-none items-center justify-between p-5 font-serif text-lg">
            {t("عطلة أسبوعية متكرّرة")}
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5">
          <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
            {g(t("مثال: حجب كل أيام الجمعة كعطلة رسمية دائمة لكِ، بحيث لا يستطيع العملاء اختيارها."), t("مثال: حجب كل أيام الجمعة كعطلة رسمية دائمة لك، بحيث لا يستطيع العملاء اختيارها."))}
          </p>
          <div className="grid sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-xs text-muted-foreground">{t("اليوم")}</label>
              <select value={weekday} onChange={(e) => setWeekday(e.target.value)} className="w-full mt-1 border border-border rounded-md px-3 py-2 bg-background">
                <option value="0">{t("الأحد")}</option>
                <option value="1">{t("الإثنين")}</option>
                <option value="2">{t("الثلاثاء")}</option>
                <option value="3">{t("الأربعاء")}</option>
                <option value="4">{t("الخميس")}</option>
                <option value="5">{t("الجمعة")}</option>
                <option value="6">{t("السبت")}</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">{t("عدد الأسابيع")}</label>
              <input type="number" min={1} max={104} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="w-full mt-1 border border-border rounded-md px-3 py-2 bg-background" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs text-muted-foreground">{t("السبب")}</label>
              <input value={recurringReason} onChange={(e) => setRecurringReason(e.target.value)} className="w-full mt-1 border border-border rounded-md px-3 py-2 bg-background" />
            </div>
          </div>
          <button onClick={blockRecurring} className="mt-4 bg-charcoal text-ivory dark:bg-gold dark:text-charcoal px-6 py-2 rounded-full hover:opacity-90 active:scale-95 transition-transform duration-200">{t("حجب كل أيام {0}", [[t("الأحد"),t("الإثنين"),t("الثلاثاء"),t("الأربعاء"),t("الخميس"),t("الجمعة"),t("السبت")][Number(weekday)]])}</button>
          </div>
        </details>

        <h2 className="font-serif text-xl mb-3">{t("الأيام المحجوبة القادمة")}</h2>
        <div className="rounded-xl border border-border bg-card overflow-hidden mb-8">
          {unavail.filter((u) => u.date >= format(new Date(), "yyyy-MM-dd")).length === 0 ? <p className="p-4 text-sm text-muted-foreground">{g(t("لا أيام محجوبة. انقري على أي يوم في التقويم لحجبه."), t("لا أيام محجوبة. انقر على أي يوم في التقويم لحجبه."))}</p> : unavail.filter((u) => u.date >= format(new Date(), "yyyy-MM-dd")).map((u) => (
            <div key={u.id} className="flex items-center justify-between p-3 border-b border-border last:border-0">
              <div><div className="text-sm">{new Date(u.date).toLocaleDateString(locale("ar-JO"), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>{u.reason && <div className="text-xs text-muted-foreground">{tx(u.reason)}</div>}</div>
              <button onClick={() => unblock(u.id)} aria-label={t("فتح اليوم")} className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><X className="h-4 w-4" /></button>
            </div>
          ))}
        </div>

        <h2 className="font-serif text-xl mb-3">{t("الحجوزات القادمة")}</h2>
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          {upcoming.length === 0
            ? <p className="p-4 text-sm text-muted-foreground">{t("لا حجوزات قادمة.")}{" "}{g(t("إذا كان عندكِ موعد خارج المنصّة، احجبي يومه من التقويم أعلاه حتى لا يصلكِ طلب عليه."), t("إذا كان عندك موعد خارج المنصّة، احجب يومه من التقويم أعلاه حتى لا يصلك طلب عليه."))}</p>
            : upcoming.map((b, i) => (
              <div key={i} className="flex items-center gap-4 border-b border-border px-4 pt-4 last:border-0">
                <DateDoor date={b.event_date} status={b.status} />
                <div className="min-w-0 flex-1 self-end pb-3">
                  <div className="truncate font-serif text-lg leading-snug">{tx(b.client_name)}</div>
                  <div className="text-xs text-muted-foreground">{new Date(b.event_date).toLocaleDateString(locale("ar-JO"), { weekday: "long" })} · {b.start_time?.slice(0,5)}–{b.end_time?.slice(0,5)}</div>
                </div>
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs">{({ quote: t("عرض سعر"), pending_deposit: t("بانتظار العربون"), confirmed: t("مؤكّد"), completed: t("مكتمل"), cancelled: t("ملغى") } as Record<string, string>)[b.status] ?? b.status}</span>
              </div>
            ))}
        </div>
      </section>
      <Sheet open={!!daySel} onOpenChange={(o) => !o && setDaySel(null)}>
        <SheetContent side="bottom" className="rounded-t-3xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {daySel && (() => {
            const label = new Date(`${daySel.date}T00:00:00`).toLocaleDateString(locale("ar-JO"), { weekday: "long", day: "numeric", month: "long" });
            const dayBookings = bookings.filter((b) => b.event_date === daySel.date && b.status !== "cancelled");
            const row = unavail.find((u) => u.id === daySel.blockedId);
            return (
              <>
                <SheetHeader className="text-start"><SheetTitle>{label}</SheetTitle></SheetHeader>
                {dayBookings.length > 0 && (
                  <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                    {dayBookings.map((b) => (
                      <li key={b.id ?? b.start_time}>
                        <button type="button" onClick={() => { setDaySel(null); if (b.id) nav({ to: "/dashboard/bookings/$id", params: { id: b.id } }); }} className="flex min-h-12 w-full items-center justify-between px-4 text-sm">
                          <span>{b.client_name}</span><span className="text-xs text-muted-foreground" dir="ltr">{b.start_time?.slice(0, 5)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {daySel.blockedId ? (
                  <>
                    <p className="mt-4 text-sm text-muted-foreground">{t("هذا اليوم محجوب — لا يظهر متاحاً للعرائس.")}{row?.reason ? ` (${row.reason})` : ""}</p>
                    <button type="button" onClick={() => { const id = daySel.blockedId!; setDaySel(null); void toggleDay(daySel.date, id); }} className="mt-4 h-12 w-full rounded-full border border-border text-sm font-medium">{t("فكّ الحجب")}</button>
                  </>
                ) : (
                  <>
                    <input value={dayReason} onChange={(e) => setDayReason(e.target.value)} maxLength={80} placeholder={t("السبب (اختياري، لا يظهر للعرائس)")} className="mt-4 h-12 w-full rounded-md border border-border bg-background px-3 text-base" />
                    <button type="button" onClick={() => { const d = daySel.date; setDaySel(null); void toggleDay(d, undefined, dayReason.trim()); }} className="mt-3 h-12 w-full rounded-full bg-gold text-sm font-medium text-charcoal">{g(t("احجبي هذا اليوم"), t("احجب هذا اليوم"))}</button>
                  </>
                )}
              </>
            );
          })()}
        </SheetContent>
      </Sheet>
      <Footer />
    </div>
  );
}