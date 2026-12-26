import { t as tr, tx } from "@/i18n";
import { EmptyState } from "@/components/ui/empty-state";
import { Lightbulb } from "lucide-react";
import { g } from "@/hooks/use-gender";
import { motion } from "framer-motion";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";
import { Header } from "@/components/site/Header";
import { BackToDashboard } from "@/components/site/BackToDashboard";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { PremiumLock, useSubscriptionLock } from "@/components/ui/PremiumLock";
import { toast } from "sonner";
import { Plus, Trash2, Save, RefreshCw, MessageCircle, Info } from "lucide-react";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { PageLoader } from "@/components/ui/loading";

export const Route = createFileRoute("/_authenticated/dashboard/whatsapp-templates")({ component: TemplatesPage });

const CATEGORIES = [
  { value: "welcome", label: "ترحيب" },
  { value: "deposit", label: "طلب عربون" },
  { value: "confirmed", label: "تأكيد" },
  { value: "reminder", label: "تذكير" },
  { value: "delivery", label: "تسليم" },
  { value: "review", label: "تقييم" },
  { value: "general", label: "عام" },
];

// متى يُستخدم كل نوع — يظهر تحت القالب كتلميح
const CATEGORY_HINT_ = (): Record<string, string> => ({
  welcome: "بعد وصول طلب حجز جديد",
  deposit: "لتذكير العروس بإرسال العربون",
  confirmed: "بعد تأكيد العربون",
  reminder: "قبل يوم التصوير",
  delivery: "عند تسليم الصور",
  review: "بعد استلام الصور",
  general: g("متى شئتِ", "متى شئت"),
});

// قيم تجريبية لمعاينة شكل الرسالة
const SAMPLE: Record<string, string> = {
  "{{client_name}}": "رنا",
  "{{event_date}}": "12 تشرين الثاني",
  "{{venue}}": "قاعة الياسمين",
  "{{deposit_amount}}": "150 د.أ",
  "{{total_price}}": "600 د.أ",
  "{{service}}": "تصوير فوتوغرافي",
  "{{tracking_url}}": "halesse/track/…",
};

const VARIABLES = [
  { k: "{{client_name}}", desc: "اسم العميلة" },
  { k: "{{event_date}}", desc: "تاريخ المناسبة" },
  { k: "{{venue}}", desc: "الموقع" },
  { k: "{{deposit_amount}}", desc: "قيمة العربون" },
  { k: "{{total_price}}", desc: "المجموع" },
  { k: "{{service}}", desc: "نوع الخدمة" },
  { k: "{{tracking_url}}", desc: "رابط تتبع الحجز" },
];

function TemplatesPage() {
  const { isLocked, lockReason, lockLoading } = useSubscriptionLock();

  const nav = useNavigate();
  const [uid, setUid] = useState<string>("");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedBodies, setSavedBodies] = useState<Record<string, string>>({});
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const confirm = useConfirm();

  const load = async (gone?: () => boolean) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return nav({ to: "/login" });
    setUid(session.user.id);
    const { data } = await supabase
      .from("whatsapp_templates")
      .select("*")
      .eq("photographer_id", session.user.id)
      .order("sort_order");
    if (gone?.()) return; // a cancelled load must not write over what was typed since
    setItems(data ?? []);
    setSavedBodies(Object.fromEntries((data ?? []).map((t: any) => [t.id, JSON.stringify([t.name, t.category, t.body])])));
    setLoading(false);
  };

  useEffect(() => { let gone = false; load(() => gone); return () => { gone = true; }; }, []);

  const seedDefaults = async () => {
    if (!uid) return;
    const { error } = await supabase.rpc("seed_default_whatsapp_templates", { _photographer_id: uid });
    if (error) return toast.error(error.message);
    toast.success(tr("تم إضافة القوالب الافتراضية"));
    load();
  };

  const addNew = async () => {
    if (!uid) return;
    const { error } = await supabase.from("whatsapp_templates").insert({
      photographer_id: uid,
      name: tr("قالب جديد"),
      category: "general",
      body: "مرحباً {{client_name}}",
      sort_order: (items[items.length - 1]?.sort_order ?? 0) + 1,
    });
    if (error) return toast.error(error.message);
    load();
  };

  const save = async (t: any) => {
    const { error } = await supabase
      .from("whatsapp_templates")
      .update({ name: t.name, category: t.category, body: t.body })
      .eq("id", t.id);
    if (error) return toast.error(error.message);
    setSavedBodies((sb) => ({ ...sb, [t.id]: JSON.stringify([t.name, t.category, t.body]) }));
    setJustSaved(t.id);
    setTimeout(() => setJustSaved((x) => (x === t.id ? null : x)), 1600);
  };

  // حذف مع تراجع: نخفي القالب فوراً ونحذفه بعد انتهاء المهلة
  const remove = (id: string) => {
    const before = items;
    const t = items.find((x) => x.id === id);
    setItems((prev) => prev.filter((x) => x.id !== id));
    let settled = false;
    const commit = async () => {
      if (settled) return;
      settled = true;
      const { error } = await supabase.from("whatsapp_templates").delete().eq("id", id);
      if (error) { toast.error(error.message); load(); }
    };
    toast(tr("حُذف قالب «{0}»", [t?.name ?? ""]), {
      duration: 5000,
      action: { label: tr("تراجع"), onClick: () => { settled = true; setItems(before); } },
      onAutoClose: commit,
      onDismiss: commit,
    });
  };

  const updateLocal = (id: string, patch: any) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };

  if (loading || lockLoading) return <PageLoader />;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="container-editorial py-12 relative">
        {isLocked && <PremiumLock reason={lockReason} />}
        <BackToDashboard />
        <div className="flex flex-wrap items-end justify-between gap-3 mt-2 mb-6">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] rtl:tracking-normal text-gold mb-1">{tr("قوالب جاهزة")}</div>
            <h1 className="font-serif text-4xl">{tr("رسائل واتساب")}</h1>
            <p className="text-sm text-muted-foreground mt-2">{g(tr("أنشئي قوالب جاهزة وأرسليها بنقرة من صفحة كل حجز."), tr("أنشئ قوالب جاهزة وأرسليها بنقرة من صفحة كل حجز."))}</p>
          </div>
          <div className="flex gap-2">
            {items.length === 0 && (
              <button onClick={seedDefaults} className="inline-flex items-center gap-2 text-sm border border-border px-4 py-2 rounded-full hover:bg-secondary active:scale-95 transition-transform duration-200">
                <RefreshCw className="h-4 w-4" /> {tr("إضافة قوالب جاهزة")}
              </button>
            )}
            <button onClick={addNew} className="inline-flex items-center gap-2 text-sm bg-charcoal text-ivory dark:bg-gold dark:text-charcoal px-4 py-2 rounded-full hover:opacity-90 active:scale-95 transition-transform duration-200">
              <Plus className="h-4 w-4" /> {tr("قالب جديد")}
            </button>
          </div>
        </div>

        <p className="mb-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 text-gold" /> {g(tr("انقري"), tr("انقر"))} {tr("على أي متغيّر تحت القالب لإضافته مكان المؤشّر — يُستبدل تلقائياً ببيانات الحجز عند الإرسال.")}
        </p>

        {items.length === 0 ? (
          <EmptyState icon={MessageCircle} title={tr("لا قوالب بعد")} description={g(tr("اضغطي «إضافة قوالب جاهزة» للبدء بـ 6 قوالب جاهزة."), tr("اضغط «إضافة قوالب جاهزة» للبدء بـ 6 قوالب جاهزة."))} />
        ) : (
          <div className="grid gap-4">
            <AnimatePresence initial={false}>
              {items.map((t) => (
                <TemplateCard
                  key={t.id}
                  t={t}
                  dirty={savedBodies[t.id] !== JSON.stringify([t.name, t.category, t.body])}
                  justSaved={justSaved === t.id}
                  onChange={(patch) => updateLocal(t.id, patch)}
                  onSave={() => save(t)}
                  onRemove={() => remove(t.id)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
}

// المحرّر يعرض المتغيرات بكلمات مفهومة [اسم العميلة] ويحفظها كرموز {{client_name}}
const toFriendly = (body: string) => VARIABLES.reduce((acc, v) => acc.split(v.k).join(`[${tx(v.desc)}]`), body ?? "");
const fromFriendly = (text: string) => VARIABLES.reduce((acc, v) => acc.split(`[${tx(v.desc)}]`).join(v.k).split(`[${v.desc}]`).join(v.k), text ?? "");

function TemplateCard({ t, dirty, justSaved, onChange, onSave, onRemove }: {
  t: any; dirty: boolean; justSaved: boolean; onChange: (patch: any) => void; onSave: () => void; onRemove: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const insert = (key: string) => {
    const el = ref.current;
    const k = toFriendly(key);
    const body: string = toFriendly(t.body ?? "");
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    const next = body.slice(0, start) + k + body.slice(end);
    onChange({ body: fromFriendly(next) });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + k.length, start + k.length);
    });
  };
  const preview = Object.entries(SAMPLE).reduce((acc, [k, v]) => acc.split(k).join(v), t.body ?? "");
  const long = (t.body ?? "").length > 600;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="grid gap-3 md:grid-cols-3 mb-1">
        <input
          value={t.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder={tr("اسم القالب")}
          className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium focus:border-gold/60 focus:outline-none"
        />
        <select
          value={t.category}
          onChange={(e) => onChange({ category: e.target.value })}
          className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
        >
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{tx(c.label)}</option>)}
        </select>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">{tr("يُستخدم:")} {CATEGORY_HINT_()[t.category] ? tx(CATEGORY_HINT_()[t.category]) : g(tr("متى شئتِ"), tr("متى شئت"))}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <textarea
            ref={ref}
            value={toFriendly(t.body)}
            onChange={(e) => onChange({ body: fromFriendly(e.target.value) })}
            rows={7}
            className="w-full rounded-xl border border-border bg-background p-3 text-sm leading-loose focus:border-gold/60 focus:outline-none"
            dir="rtl"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {VARIABLES.map((v) => (
              <button
                key={v.k}
                type="button"
                onClick={() => insert(v.k)}
                className="rounded-full border border-gold/30 bg-gold/5 px-2.5 py-1 text-[11px] text-gold transition-colors hover:bg-gold/15 active:scale-95"
              >
                + {tx(v.desc)}
              </button>
            ))}
          </div>
          {long && <p className="mt-2 text-xs text-foreground">{g(tr("الرسائل القصيرة تُقرأ أكثر — حاولي الاختصار."), tr("الرسائل القصيرة تُقرأ أكثر — حاول الاختصار."))}</p>}
        </div>

        {/* معاينة كما تصل في واتساب */}
        <div className="rounded-xl bg-[#e5ddd5] p-4 dark:bg-[#0b141a]">
          <div className="mb-2 text-[11px] text-black/65 dark:text-white/65">{tr("معاينة (ببيانات تجريبية)")}</div>
          <motion.div
            key={preview.length}
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 1 }}
            className="ms-auto max-w-[90%] whitespace-pre-wrap rounded-xl rounded-tr-sm bg-[#dcf8c6] px-3 py-2 text-sm leading-relaxed text-black shadow-sm dark:bg-[#005c4b] dark:text-white"
          >
            {preview || "…"}
          </motion.div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <button onClick={onRemove} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
          <Trash2 className="h-3.5 w-3.5" /> {tr("حذف")}
        </button>
        <button
          onClick={onSave}
          disabled={!dirty && !justSaved}
          className="inline-flex items-center gap-1 rounded-full bg-charcoal px-4 py-1.5 text-xs text-ivory transition-transform active:scale-95 disabled:opacity-40 dark:bg-gold dark:text-charcoal"
        >
          {justSaved ? <><Check className="h-3.5 w-3.5" /> {tr("حُفظ")}</> : <><Save className="h-3.5 w-3.5" /> {dirty ? tr("حفظ") : tr("محفوظ")}</>}
        </button>
      </div>
    </motion.div>
  );
}
