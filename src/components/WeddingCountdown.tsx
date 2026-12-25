import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { locale, t as tr, tx } from "@/i18n";
import { jordanToday } from "@/lib/validation";
import { useIntro } from "@/lib/intro";

// كم بقي ليوم العرس، مرسوماً باب: كلما اقترب اليوم طال ضوؤه. وبجانبه قائمة تجهيز تكتمل من حالة الحجز.
// يظهر فقط قبل الموعد (وفي يومه) ولحجز غير ملغى.

type Props = {
  eventDate: string; // YYYY-MM-DD
  photographerName: string;
  steps: { label: string; done: boolean; target?: string }[];
};

const dayWord = (d: number) => {
  const r = d % 100;
  return d <= 2 ? tr("يوم") : r >= 3 && r <= 10 ? tr("أيام") : tr("يوماً");
};

export function WeddingCountdown({ eventDate, photographerName, steps }: Props) {
  const intro = useIntro();
  // يبدأ null كي يطابق رسم الخادم، ثم يحسبه المتصفح بتاريخ عمّان
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    setToday(jordanToday());
    const id = setInterval(() => setToday(jordanToday()), 60_000);
    return () => clearInterval(id);
  }, []);

  if (today === null) return null;
  const days = Math.round((Date.parse(eventDate) - Date.parse(today)) / 86400000);
  if (!(days >= 0)) return null;
  const isToday = days === 0;
  const done = steps.filter((x) => x.done).length;
  // نصف سنة وأبعد: ضوء قصير. يوم العرس: يملأ الأرض
  const reach = 0.28 + 0.72 * (1 - Math.min(days, 180) / 180);

  return (
    <section aria-label={tr("العدّ التنازلي ليوم العرس")} className="mb-6 grid overflow-hidden rounded-2xl border border-border bg-card sm:mb-8 sm:grid-cols-2">
      <div className="p-5 pb-0 sm:order-2 sm:p-8 sm:pb-0">
        <div className="text-xs text-gold ltr:tracking-[0.2em]">{isToday ? tr("اليوم يومكِ") : tr("العدّ التنازلي ليومكِ")}</div>
        <p className="mt-1 text-sm text-muted-foreground">
          {tr("مع {0} ·", [photographerName])}{" "}
          {new Date(`${eventDate}T12:00:00+03:00`).toLocaleDateString(locale("ar-JO"), { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <div dir="ltr" className="relative mt-6 h-[190px] sm:h-[250px]">
          <svg viewBox="0 0 360 250" preserveAspectRatio="xMinYMax meet" aria-hidden className="absolute bottom-0 left-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id="day-door" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#EBDDD1" />
                <stop offset="1" stopColor="#C9AC92" />
              </linearGradient>
              <linearGradient id="day-light" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#C9AC92" stopOpacity="0.6" />
                <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
              </linearGradient>
            </defs>
            <motion.path
              d="M150 92C152 172 220 236 400 250H150Z" fill="url(#day-light)"
              initial={intro ? { scaleX: 0 } : false}
              animate={{ scaleX: reach }}
              style={{ originX: 0, originY: 1 }}
              transition={{ duration: 1.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            />
            <path d="M14 250V86a68 68 0 0 1 136 0v164z" fill="url(#day-door)" />
            <path d="M2 -6V250M2 86a80 80 0 0 1 160 0v26" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" className="text-foreground/70" />
            <g textAnchor="middle" fill="#2E2622" className="font-serif">
              {isToday ? (
                <text x="82" y="150" fontSize="34">{tr("مبروك")}</text>
              ) : (
                <>
                  <text x="82" y="146" fontSize={days > 99 ? 58 : 70} className="tabular-nums">{days.toLocaleString(locale("ar-JO"))}</text>
                  <text x="82" y="180" fontSize="18">{dayWord(days)}</text>
                </>
              )}
            </g>
          </svg>
        </div>
      </div>

      {/* قائمة التجهيز */}
      <div className="border-t border-border p-5 sm:border-t-0 sm:p-8 sm:rtl:border-l sm:ltr:border-r">
        <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>{tr("جاهزية يومكِ")}</span>
          <span className="tabular-nums">{tx(done)}/{tx(steps.length)}</span>
        </div>
        <ul className="space-y-1">
          {steps.map((st) => (
            <li key={st.label} className={st.done ? "hidden sm:block" : ""}>
              <button
                type="button"
                disabled={st.done || !st.target}
                onClick={() => st.target && document.getElementById(st.target)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-start text-sm disabled:cursor-default enabled:hover:bg-secondary/60"
              >
                <svg viewBox="0 0 20 27" aria-hidden className="h-[27px] w-5 shrink-0">
                  <path d="M1 26V10a9 9 0 0 1 18 0v16z" fill={st.done ? "#C9AC92" : "none"} stroke="#C9AC92" strokeWidth="1.2" />
                  {st.done && <path d="M6 15.5l2.8 2.8 5.2-6" fill="none" stroke="#2E2622" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
                <span className={st.done ? "text-muted-foreground" : "text-foreground"}>{tx(st.label)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
