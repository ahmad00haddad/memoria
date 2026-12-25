import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useIntro } from "@/lib/intro";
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

/** Every stage is a door. A finished one is lit, the current one is opening, the rest wait in outline. */
export function DoorSteps({ stages, onDark = false, className = "" }: { stages: BookingStage[]; onDark?: boolean; className?: string }) {
  const intro = useIntro();
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  const current = stages.findIndex((s) => !s.done);
  const wait = onDark ? "text-ivory/25 dark:text-foreground/25" : "text-foreground/20";
  return (
    <ol className={`grid ${className}`} style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }} aria-label={t("مراحل الحجز")}>
      {stages.map((s, i) => {
        const now = i === current;
        const light = s.done ? 1 : now ? 0.42 : 0;
        return (
          <li key={s.key} aria-current={now ? "step" : undefined} className="flex flex-col items-center text-center">
            <svg viewBox="0 0 40 46" aria-hidden className="h-10 w-full max-w-[40px] overflow-visible sm:h-12">
              <defs>
                <clipPath id={`door-${s.key}`}><path d="M8 45V18a12 12 0 0 1 24 0v27z" /></clipPath>
              </defs>
              <g clipPath={`url(#door-${s.key})`}>
                <motion.rect
                  x="8" width="24" height="40" fill="#C9AC92"
                  initial={intro ? { y: 46 } : false}
                  animate={{ y: on || !intro ? 45 - 39 * light : 46 }}
                  transition={{ duration: 0.9, delay: intro ? 0.15 + i * 0.09 : 0, ease: [0.22, 1, 0.36, 1] }}
                />
              </g>
              <path
                d="M8 45V18a12 12 0 0 1 24 0v27" fill="none" strokeWidth="1" stroke="currentColor"
                className={s.done || now ? "text-[#C9AC92]" : wait}
              />
            </svg>
            {/* one floor under all the doors */}
            <span className={`h-px w-full ${s.done ? "bg-[#C9AC92]" : onDark ? "bg-ivory/15 dark:bg-border" : "bg-border"}`} />
            <span
              className={`mt-2 px-0.5 text-[10px] leading-tight sm:text-[11px] ${now ? "text-gold" : `hidden sm:inline ${onDark ? (s.done ? "text-ivory/80 dark:text-foreground" : "text-ivory/60 dark:text-muted-foreground") : s.done ? "text-foreground" : "text-muted-foreground"}`}`}
            >
              {tx(s.label)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
