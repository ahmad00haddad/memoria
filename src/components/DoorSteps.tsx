import { useEffect, useId, useState, type ReactNode } from "react";
import { t, tx } from "@/i18n";

export type BookingStage = { key: string; label: string; done: boolean };

/** One list of stages for the bride and the photographer: both look at the same doors. */
export function bookingStages(b: any, approvalLabel: string): BookingStage[] {
  const awaiting = !!b.needs_approval && !b.approved_at && (b.status === "pending_deposit" || b.status === "quote");
  const over = !!b.delivered_at || b.status === "completed";
  return [
    { key: "request", label: t("طلب الحجز"), done: true },
    { key: "approval", label: approvalLabel, done: !awaiting },
    { key: "deposit", label: t("إرسال العربون"), done: !!b.deposit_sent_at },
    { key: "confirmed", label: t("تأكيد الحجز"), done: !!b.deposit_confirmed_at || ["confirmed", "completed"].includes(b.status) },
    { key: "shoot", label: t("يوم التصوير"), done: (!!b.production_stage && b.production_stage !== "awaiting") || over },
    ...(Math.max(0, Number(b.total_price || 0) - Number(b.deposit_amount || 0)) > 0
      ? [{ key: "balance", label: t("باقي المبلغ"), done: !!b.final_paid_at || b.status === "completed" }]
      : []),
    { key: "editing", label: t("التحرير"), done: ["editing", "ready", "delivered", "completed"].includes(b.production_stage) || over },
    { key: "delivered", label: t("التسليم"), done: over },
  ];
}

/** One small door holding as much light as `fill` says (0 to 1). */
export function FillDoor({ fill, className = "", children }: { fill: number; className?: string; children?: ReactNode }) {
  const id = useId();
  return (
    <span className={`relative inline-grid place-items-center ${className}`}>
      <svg viewBox="0 0 26 40" aria-hidden className="absolute inset-0 h-full w-full">
        <defs>
          <clipPath id={id}><path d="M1 39V13a12 12 0 0 1 24 0v26z" /></clipPath>
        </defs>
        <g clipPath={`url(#${id})`}>
          <rect width="26" height="40" fill="#C9AC92" className="transition-transform duration-300" style={{ transform: `translateY(${40 - 40 * Math.min(1, Math.max(0, fill))}px)` }} />
        </g>
        <path d="M1 39V13a12 12 0 0 1 24 0v26z" fill="none" stroke="#C9AC92" strokeWidth="1" />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  );
}

/**
 * One door for a whole journey: it opens a little more with every step, and its light reaches further.
 * The light runs towards the words: they come before the door, or after it with `start`.
 * `moment` remembers how open it was on the last visit, so the change since then is what moves.
 */
export function OpeningDoor({ open, moment, start = false, className = "h-[108px] w-[72px]", children }: { open: number; moment?: string; start?: boolean; className?: string; children?: ReactNode }) {
  const id = useId();
  const key = `halesse.door.${moment}`;
  const [now, setNow] = useState(() => {
    if (!moment) return open;
    try { return Math.min(open, Number(localStorage.getItem(key) ?? 0)); } catch { return open; }
  });
  useEffect(() => {
    if (!moment) return setNow(open);
    try { localStorage.setItem(key, String(open)); } catch { /* private mode */ }
    const wait = setTimeout(() => setNow(open), 350);
    return () => clearTimeout(wait);
  }, [open, moment, key]);
  const shut = (1 - Math.min(1, Math.max(0.1, now))) * 50;
  return (
    <span className={`relative inline-grid shrink-0 place-items-center ${className}`}>
      <svg viewBox="0 0 72 108" preserveAspectRatio="none" aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${start ? "rtl:-scale-x-100" : "ltr:-scale-x-100"}`}>
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="270" y2="0">
            <stop offset="0" stopColor="#C9AC92" stopOpacity="0.5" />
            <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M72 34C73 74 124 98 270 108H72Z" fill={`url(#${id})`}
          className="open-door-move" style={{ opacity: now, transform: `scaleX(${0.3 + 0.7 * now})` }}
        />
        <path d="M0.5 108V36a35.5 35.5 0 0 1 71 0v72" fill="none" stroke="#C9AC92" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden className="open-door-move absolute inset-0 rounded-t-full bg-gradient-to-b from-[#EBDDD1] to-[#C9AC92]" style={{ clipPath: `inset(0 ${shut}% 0 ${shut}%)` }} />
      {children && <span className="open-door-move relative pt-3 text-center text-[#2E2622]" style={{ opacity: now >= open ? 1 : 0 }}>{children}</span>}
    </span>
  );
}

/** The line follows reading direction. Only the first unfinished stage has an opening. */
export function DoorSteps({ stages, onDark = false, label, className = "" }: { stages: BookingStage[]; onDark?: boolean; label?: string; className?: string }) {
  const current = stages.findIndex((s) => !s.done);
  const sand = onDark ? "bg-[#E6DACF]/35" : "bg-border dark:bg-[#E6DACF]/35";
  return (
    <ol className={`relative grid ${current >= 0 ? "max-sm:pb-8" : ""} ${className}`} style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }} aria-label={label ?? t("مراحل الحجز")}>
      {stages.map((s, i) => {
        const now = i === current;
        return (
          <li key={s.key} aria-current={now ? "step" : undefined} className="flex min-w-0 flex-col items-center text-center">
            <span id={`door-${s.key}`} aria-hidden className="flex h-6 w-full items-end">
              {now ? (
                <>
                  <span className={`h-px flex-1 ${i > 0 ? "bg-[#C9AC92]" : sand}`} />
                  <span className={`h-6 w-4 rounded-t-full border border-b-0 ${onDark ? "border-ivory" : "border-foreground"}`} />
                  <span className={`h-px flex-1 ${sand}`} />
                </>
              ) : (
                <span className={`h-px w-full ${s.done ? "bg-[#C9AC92]" : sand}`} />
              )}
            </span>
            <span
              className={`mt-2 px-0.5 text-[13px] leading-snug [overflow-wrap:anywhere] ${now ? "font-semibold max-sm:absolute max-sm:inset-x-0 max-sm:top-6" : "hidden sm:inline"} ${onDark ? "text-ivory" : now || s.done ? "text-foreground" : "text-muted-foreground"}`}
            >
              {tx(s.label)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Prices and totals retain the distinction between active and inactive values. */
export function MetricValue({ value, unit, lit = true }: { value: string | number; unit?: string; lit?: boolean }) {
  const n = String(value);
  return (
    <span className={`flex w-16 shrink-0 flex-col items-center self-center pb-4 [overflow-wrap:anywhere] ${lit ? "text-foreground" : "text-muted-foreground"}`}>
      <span className={`font-serif leading-none tabular-nums ${n.length > 4 ? "text-lg" : n.length > 3 ? "text-2xl" : "text-3xl"}`}>{n}</span>
      {unit && <span className="mt-1.5 text-[13px] leading-none">{unit}</span>}
    </span>
  );
}
