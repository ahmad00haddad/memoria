import { useEffect, useState } from "react";
import { DayDoor } from "@/components/DateDoor";
import { locale, t as tr, tx } from "@/i18n";
import { jordanToday } from "@/lib/validation";

// كم بقي ليوم العرس، مرسوماً باب: كلما اقترب اليوم طال ضوؤه. وبجانبه قائمة تجهيز تكتمل من حالة الحجز.
// يظهر فقط قبل الموعد (وفي يومه) ولحجز غير ملغى.

type Props = {
  eventDate: string; // YYYY-MM-DD
  photographerName: string;
  steps: { label: string; done: boolean; target?: string }[];
};

export function WeddingCountdown({ eventDate, photographerName, steps }: Props) {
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

  return (
    <section aria-label={tr("العدّ التنازلي ليوم العرس")} className="mb-6 grid overflow-hidden rounded-2xl border border-border bg-card sm:mb-8 sm:grid-cols-2">
      <div className="p-5 pb-0 sm:order-2 sm:p-8 sm:pb-0">
        <div className="text-xs text-gold ltr:tracking-[0.2em]">{isToday ? tr("اليوم يومكِ") : tr("العدّ التنازلي ليومكِ")}</div>
        <p className="mt-1 text-sm text-muted-foreground">
          {tr("مع {0} ·", [photographerName])}{" "}
          {new Date(`${eventDate}T12:00:00+03:00`).toLocaleDateString(locale("ar-JO"), { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <DayDoor days={days} className="mt-6 h-[190px] sm:h-[250px]" />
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
