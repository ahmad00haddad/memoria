import { useId } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { daysFromToday, relativeDay } from "@/components/dashboard/focus";
import { useIntro } from "@/lib/intro";
import { locale, t, tx } from "@/i18n";

const at = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00`);

/** A date as a door: lit when the booking is sure, only an outline while it waits, faint when cancelled. */
export function DateDoor({ date, status }: { date: string; status?: string }) {
  const sure = status === "confirmed" || status === "completed";
  const look = sure
    ? "bg-gradient-to-b from-[#EBDDD1] to-[#C9AC92] text-[#2E2622]"
    : status === "cancelled"
      ? "border border-b-0 border-border text-muted-foreground"
      : "border border-b-0 border-[#C9AC92] text-foreground";
  return (
    <span className={`flex h-[68px] w-14 shrink-0 flex-col items-center justify-center rounded-t-full pt-2 text-center ${look}`}>
      <span className="font-serif text-2xl leading-none tabular-nums">{at(date).toLocaleDateString(locale("ar-JO"), { day: "numeric" })}</span>
      <span className="mt-1 text-[10px] leading-none">{at(date).toLocaleDateString(locale("ar-JO"), { month: "short" })}</span>
    </span>
  );
}

const dayWord = (d: number) => {
  const r = d % 100;
  return d <= 2 ? t("يوم") : r >= 3 && r <= 10 ? t("أيام") : t("يوماً");
};

/** The number of days left, standing in the door. The closer the day, the longer its light. */
export function DayDoor({ days, className = "" }: { days: number; className?: string }) {
  const intro = useIntro();
  const id = useId();
  // half a year away or more: a short light. The day itself: it fills the floor
  const reach = 0.28 + 0.72 * (1 - Math.min(days, 180) / 180);
  return (
    <div dir="ltr" className={`relative ${className}`}>
      <svg viewBox="0 0 170 250" preserveAspectRatio="xMinYMax meet" aria-hidden className="absolute bottom-0 left-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#EBDDD1" />
            <stop offset="1" stopColor="#C9AC92" />
          </linearGradient>
          <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#C9AC92" stopOpacity="0.6" />
            <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d="M150 92C152 172 220 236 400 250H150Z"
          fill={`url(#${id}l)`}
          initial={intro ? { scaleX: 0 } : false}
          animate={{ scaleX: reach }}
          style={{ originX: 0, originY: 1 }}
          transition={{ duration: 1.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
        <path d="M14 250V86a68 68 0 0 1 136 0v164z" fill={`url(#${id}d)`} />
        <path d="M2 -6V250M2 86a80 80 0 0 1 160 0v26" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" className="text-foreground/70" />
        <g textAnchor="middle" fill="#2E2622" className="font-serif">
          {days === 0 ? (
            <text x="82" y="152" fontSize="34">{t("اليوم")}</text>
          ) : (
            <>
              <text x="82" y="146" fontSize={days > 99 ? 58 : 70} className="tabular-nums">{days.toLocaleString(locale("ar-JO"))}</text>
              <text x="82" y="180" fontSize="18">{dayWord(days)}</text>
            </>
          )}
        </g>
      </svg>
      <span className="sr-only">{days} {dayWord(days)}</span>
    </div>
  );
}

export type NextEvent = { id: string; client_name: string | null; event_date: string; status: string };

/** The next sure wedding stands in the door; the two after it wait beside it. */
export function NextWeddings({ events }: { events?: NextEvent[] }) {
  const [first, ...rest] = (events ?? []).filter((e) => daysFromToday(e.event_date) >= 0);
  if (!first) return null;
  const days = daysFromToday(first.event_date);
  return (
    <section className="mb-10 grid overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[3fr_2fr]">
      <Link to="/dashboard/bookings/$id" params={{ id: first.id }} className="group relative block min-h-[190px] overflow-hidden p-5 sm:p-8">
        <div className="text-xs text-gold ltr:tracking-[0.2em]">{t("العرس القادم")}</div>
        <div className="mt-1 max-w-[55%] font-serif text-2xl leading-tight sm:text-3xl">{tx(first.client_name || t("العميلة"))}</div>
        <div className="mt-1.5 max-w-[55%] text-sm text-muted-foreground">
          {at(first.event_date).toLocaleDateString(locale("ar-JO"), { weekday: "long", day: "numeric", month: "long" })}
        </div>
        <div className="absolute bottom-0 end-5 h-[160px] w-[110px] sm:end-8 sm:h-[180px] ltr:end-20"><DayDoor days={days} className="h-full" /></div>
      </Link>
      {rest.length > 0 && (
        <ul className="divide-y divide-border border-t border-border md:border-s md:border-t-0">
          {rest.map((e) => (
            <li key={e.id}>
              <Link to="/dashboard/bookings/$id" params={{ id: e.id }} className="flex items-end gap-4 px-5 pt-4 transition-colors hover:bg-secondary/50">
                <DateDoor date={e.event_date} status={e.status} />
                <span className="min-w-0 pb-3">
                  <span className="block truncate text-sm font-medium">{tx(e.client_name || t("العميلة"))}</span>
                  <span className="block text-xs text-muted-foreground">{relativeDay(daysFromToday(e.event_date))}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
