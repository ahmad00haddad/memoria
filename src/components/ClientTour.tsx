import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Images, CalendarCheck, ShieldCheck, X, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { t, tx } from "@/i18n";

const STORAGE_KEY = "client_tour_v2";

export interface TourState {
  status: "idle" | "active" | "completed" | "skipped";
  step: number;
  startedAt: string | null;
  completedAt: string | null;
  userId: string | null;
  /** الخطوة التالية تنتظر صفحتها: لا يظهر الكرت حتى تفتحها العروس بنفسها */
  waiting?: boolean;
}

export function getTourState(): TourState {
  if (typeof window === "undefined") return { status: "idle", step: 0, startedAt: null, completedAt: null, userId: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { status: "idle", step: 0, startedAt: null, completedAt: null, userId: null };
}

export function saveTourState(state: TourState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("tour-state-change"));
  } catch { /* ignore */ }
}

export function resetTour() {
  saveTourState({ status: "idle", step: 0, startedAt: null, completedAt: null, userId: null });
}

export function startTour() {
  const current = getTourState();
  saveTourState({
    ...current,
    status: "active",
    step: 0,
    startedAt: new Date().toISOString(),
    completedAt: null,
    waiting: false,
  });
}

export function useTourState() {
  // نبدأ بحالة الخادم ثم نقرأ التخزين بعد التركيب لتفادي اختلاف الـ hydration
  const [state, setState] = useState<TourState>({ status: "idle", step: 0, startedAt: null, completedAt: null, userId: null });
  useEffect(() => {
    setState(getTourState());
    const onStorage = () => setState(getTourState());
    window.addEventListener("tour-state-change", onStorage);
    return () => window.removeEventListener("tour-state-change", onStorage);
  }, []);
  
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const current = getTourState();
      const uid = session?.user?.id || null;
      if (current.userId !== uid) {
        saveTourState({ ...current, userId: uid });
      }
    });
  }, []);

  return state;
}

type Step = {
  icon: typeof Search;
  title: string;
  desc: string;
  cta: string;
  to?: string;
  match: (p: string) => boolean;
};

const STEPS: Step[] = [
  {
    icon: Search,
    title: "١. ابحثي عن مصوّرتكِ",
    desc: "اختاري المدينة وتاريخ عرسكِ، فتظهر لكِ المصوّرات المتاحة فيه فقط.",
    cta: "فهمت",
    match: (p) => p.startsWith("/search"),
  },
  {
    icon: Images,
    title: "٢. قارني الأعمال والأسعار",
    desc: "هنا ترين الصور والباقات والأسعار، وتقييمات من حجزن قبلكِ. قارني بين أكثر من صفحة قبل أن تقرّري.",
    cta: "التالي",
    match: (p) => p.startsWith("/photographers/"),
  },
  {
    icon: CalendarCheck,
    title: "٣. اختاري التاريخ وأرسلي الطلب",
    desc: "التقويم يعرض الأيام المتاحة فقط. الطلب لا يكلّفكِ شيئاً، والردّ يصلكِ خلال 24 إلى 72 ساعة حسب مهلة المصوّرة.",
    cta: "التالي",
    match: (p) => p.startsWith("/photographers/") && !p.endsWith("/book"),
  },
  {
    icon: ShieldCheck,
    title: "٤. العربون والمتابعة",
    desc: "بعد قبول الطلب تحوّلين العربون مباشرة، ومن رابط المتابعة ترين كل خطوة حتى استلام صوركِ.",
    cta: "فهمت، لنبدأ",
    match: () => false,
  },
];

const HIDDEN_PREFIXES = ["/dashboard", "/admin", "/onboarding", "/login", "/photographers/join", "/for-photographers", "/reset-password", "/forgot-password", "/notifications", "/app"];

export function ClientTour() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const nav = useNavigate();
  const state = useTourState();
  // لا نعرض الجولة فوق شاشة اختيار الدور في الرئيسية
  const [gateOpen, setGateOpen] = useState(false);
  useEffect(() => {
    const on = (e: Event) => setGateOpen(!!(e as CustomEvent).detail);
    window.addEventListener("memoria-role-gate", on);
    window.addEventListener("memoria-tour-hide", on);
    return () => {
      window.removeEventListener("memoria-role-gate", on);
      window.removeEventListener("memoria-tour-hide", on);
    };
  }, []);

  // Smart launch logic
  useEffect(() => {
    if (state.status === "idle" && pathname.startsWith("/search")) {
      startTour();
    }
  }, [pathname, state.status]);

  // Advance step based on location
  useEffect(() => {
    if (state.status !== "active") return;
    const i = STEPS.findIndex((s) => s.match(pathname));
    if (i > -1 && (i > state.step || (state.waiting && i === state.step))) {
      saveTourState({ ...state, step: i, waiting: false });
    }
  }, [pathname, state]);

  const finish = (skipped = false) => {
    saveTourState({
      ...state,
      status: skipped ? "skipped" : "completed",
      completedAt: new Date().toISOString(),
    });
  };

  // تظهر فقط في صفحتي البحث وملف المصوّرة — لا فوق الرئيسية أو الأسعار أو الصفحات الأخرى
  const hidden = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p)) || !(pathname.startsWith("/search") || pathname.startsWith("/photographers/"));
  if (state.status !== "active" || hidden || gateOpen) return null;

  const s = STEPS[state.step];
  // بعد «فهمت» في البحث: نختفي حتى تفتح صفحة مصوّرة
  if (!s || (state.waiting && !s.match(pathname))) return null;
  const onProfile = pathname.startsWith("/photographers/");
  const Icon = s.icon;
  const isLast = state.step === STEPS.length - 1;

  const onCta = () => {
    if (isLast) return finish(false);
    if (s.to && pathname !== s.to) {
      saveTourState({ ...state, step: state.step + 1 });
      nav({ to: s.to });
      return;
    }
    // الخطوة التالية في صفحة أخرى؟ ننتظرها هناك بدل أن نغطّي هذه الصفحة
    const nextIdx = state.step + 1;
    const waiting = nextIdx < STEPS.length - 1 && !STEPS[nextIdx].match(pathname);
    saveTourState({ ...state, step: nextIdx, waiting });
  };

  return (
    <AnimatePresence>
      <motion.div
        key={state.step}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-x-3 z-50 mx-auto max-w-md sm:bottom-6 ${onProfile ? "bottom-24" : "bottom-20"}`}
        role="dialog"
        aria-label={t("جولة تعريفية سريعة")}
      >
        <div className="rounded-sm border border-border bg-card p-4 shadow-soft backdrop-blur">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/15">
              <Icon className="h-5 w-5 text-gold" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-serif text-base leading-snug text-foreground">{tx(s.title)}</h2>
                <button onClick={() => finish(true)} aria-label={t("إغلاق الجولة")} className="-m-2 grid h-11 w-11 shrink-0 place-items-center text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{tx(s.desc)}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full transition ${i <= state.step ? "bg-gold" : "bg-secondary"}`} />
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <button onClick={() => finish(true)} className="min-h-11 px-1 text-xs text-muted-foreground hover:text-foreground">
              {t("تخطّي الجولة")}
            </button>
            <button
              onClick={onCta}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-charcoal px-5 text-sm font-medium text-ivory hover:opacity-90 dark:bg-gold dark:text-charcoal"
            >
              {tx(s.cta)} {s.to && pathname !== s.to ? <ArrowLeft className="h-3.5 w-3.5" /> : null}
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
