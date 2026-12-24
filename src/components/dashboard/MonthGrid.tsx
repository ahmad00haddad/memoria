import { useMemo, useState } from "react";
import { g } from "@/hooks/use-gender";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { locale } from "@/i18n";
import { t, tx } from "@/i18n";

type Booking = { id?: string; event_date: string; status: string; client_name: string; start_time?: string };
type Blocked = { id: string; date: string; reason: string | null };

const WEEKDAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * تقويم شهري مرئي: الحجوزات نقاط ذهبية، الأيام المحجوبة مشطوبة.
 * نقرة على يوم فارغ تحجبه، ونقرة على يوم محجوب تفتحه.
 */
export function MonthGrid({ bookings, blocked, onToggle, onOpenBooking }: {
  bookings: Booking[];
  blocked: Blocked[];
  onToggle: (date: string, blockedId?: string) => void;
  onOpenBooking: (b: Booking) => void;
}) {
  const [ticked, setTicked] = useState<string | null>(null);
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; });
  const [dir, setDir] = useState(0);
  const todayKey = ymd(new Date());

  const byDate = useMemo(() => {
    const m: Record<string, Booking[]> = {};
    for (const b of bookings) if (b.status !== "cancelled") (m[b.event_date] ??= []).push(b);
    return m;
  }, [bookings]);
  const blockedByDate = useMemo(() => Object.fromEntries(blocked.map((u) => [u.date, u])), [blocked]);

  const days = useMemo(() => {
    const first = new Date(cursor);
    const startPad = first.getDay();
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = Array.from({ length: startPad }, () => null);
    for (let i = 1; i <= count; i++) cells.push(new Date(first.getFullYear(), first.getMonth(), i));
    return cells;
  }, [cursor]);

  const monthDays = days.filter(Boolean) as Date[];
  const booked = monthDays.filter((d) => byDate[ymd(d)]).length;
  const blockedCount = monthDays.filter((d) => blockedByDate[ymd(d)]).length;
  const isCurrentMonth = cursor.getMonth() === new Date().getMonth() && cursor.getFullYear() === new Date().getFullYear();

  const shift = (n: number) => {
    setDir(n);
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl">{cursor.toLocaleDateString(locale("ar-JO"), { month: "long", year: "numeric" })}</h2>
          <p className="text-xs text-muted-foreground tabular-nums">{t("{0} محجوزة · {1} محجوبة · {2} متاحة", [booked, blockedCount, monthDays.length - booked - blockedCount])}</p>
        </div>
        <div className="flex items-center gap-1">
          {!isCurrentMonth && (
            <button onClick={() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); setDir(d < cursor ? -1 : 1); setCursor(d); }} className="rounded-full border border-border px-3 py-1 text-xs hover:bg-secondary">{t("اليوم")}</button>
          )}
          <button onClick={() => shift(-1)} aria-label={t("الشهر السابق")} className="elastic-press grid h-8 w-8 place-items-center rounded-full hover:bg-secondary"><ChevronRight className="h-4 w-4" /></button>
          <button onClick={() => shift(1)} aria-label={t("الشهر التالي")} className="elastic-press grid h-8 w-8 place-items-center rounded-full hover:bg-secondary"><ChevronLeft className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground mb-1">
        {WEEKDAYS.map((w) => <div key={w} className="py-1">{tx(w)}</div>)}
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={cursor.toISOString()}
            custom={dir}
            initial={{ x: dir > 0 ? "-30%" : "30%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir > 0 ? "30%" : "-30%", opacity: 0 }}
            transition={{ x: { type: "spring", stiffness: 320, damping: 22 }, opacity: { duration: 0.2 } }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={(_, { offset }) => { if (offset.x > 60) shift(1); else if (offset.x < -60) shift(-1); }}
            className="grid grid-cols-7 gap-1"
          >
            {days.map((d, i) => {
              if (!d) return <div key={`p${i}`} />;
              const key = ymd(d);
              const bks = byDate[key] ?? [];
              const blk = blockedByDate[key];
              const past = key < todayKey;
              const isToday = key === todayKey;
              return (
                <button
                  key={key}
                  disabled={past && !bks.length}
                  onClick={() => { if (bks.length) onOpenBooking(bks[0]); else { setTicked(key); onToggle(key, blk?.id); } }}
                  title={bks.length ? bks.map((b) => b.client_name).join(t("،")) : blk ? t("محجوب{0} · {1} لفتحه", [blk.reason ? ` — ${blk.reason}` : "", g("انقري", "انقر")]) : g(t("انقري لحجب هذا اليوم"), t("انقر لحجب هذا اليوم"))}
                  className={`group relative flex aspect-square sm:aspect-auto sm:h-14 flex-col items-center justify-center rounded-xl text-sm tabular-nums transition-colors
                    ${bks.length ? "bg-gold/40 text-foreground hover:bg-gold/50" : blk ? "bg-secondary/40 text-muted-foreground" : past ? "text-muted-foreground/40" : "hover:bg-secondary"}
                    ${isToday ? "ring-2 ring-gold/60" : ""}`}
                >
                  <span key={ticked === key ? `t-${!!blk}` : "n"} className={`inline-block ${ticked === key ? "day-tick" : ""} ${blk && !bks.length ? "line-through decoration-muted-foreground/60" : ""}`}>{d.getDate()}</span>
                  {bks.length > 0 && (
                    <span className="absolute bottom-1.5 flex gap-0.5">
                      {bks.slice(0, 3).map((_, j) => (
                        <motion.span key={j} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15 + j * 0.05 }} className="h-1 w-1 rounded-full bg-foreground/60" />
                      ))}
                    </span>
                  )}
                  {bks.length > 1 && <span className="absolute top-1 end-1 text-[9px] text-foreground">{tx(bks.length)}</span>}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-gold/60" />{" "}{t("حجز")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-border bg-secondary/40" />{" "}{t("محجوب (لا يظهر للعرائس)")}</span>
        <span className="ms-auto">{g(t("انقري على يوم لحجبه أو فتحه"), t("انقر على يوم لحجبه أو فتحه"))}</span>
      </div>
    </div>
  );
}
