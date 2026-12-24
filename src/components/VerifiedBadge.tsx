import { getLang, dirOf } from "@/i18n";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { t, tx } from "@/i18n";

type Props = { variant?: "pill" | "icon"; className?: string; gender?: string | null };

const POINTS_F = [
  "هوية المصوّرة مطابقة لوثيقة رسمية",
  "أعمالها الظاهرة في الملف تعود لها فعلاً",
  "تمت مراجعة الملف يدوياً من فريق هالِس",
];
const POINTS_M = [
  "هوية المصوّر مطابقة لوثيقة رسمية",
  "أعماله الظاهرة في الملف تعود له فعلاً",
  "تمت مراجعة الملف يدوياً من فريق هالِس",
];

/** The platform's seal: a lit door with a check inside. Keeps its own colours on every photographer theme. */
export function DoorCheck({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className={`shrink-0 ${className}`}>
      <path d="M3.5 19V8a6.5 6.5 0 0 1 13 0v11z" fill="#C9AC92" stroke="#FAF7F2" strokeWidth="1" />
      <path d="M6.8 11.4l2.2 2.3 4.3-4.8" fill="none" stroke="#2E2622" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VerifiedBadge({ variant = "pill", className = "", gender }: Props) {
  const m = gender === "male";
  const POINTS = m ? POINTS_M : POINTS_F;
  // داخل بطاقات قابلة للنقر (رابط) لا نضع زراً، فقط أيقونة مع تلميح.
  if (variant === "icon") {
    return (
      <span className={`inline-flex shrink-0 ${className}`} title={m ? t("مصوّر موثّق من هالِس") : t("مصوّرة موثّقة من هالِس")} role="img" aria-label={m ? t("مصوّر موثّق") : t("مصوّرة موثّقة")}>
        <DoorCheck />
      </span>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={m ? t("مصوّر موثّق من هالِس، اضغطي لمعرفة المعنى") : t("مصوّرة موثّقة من هالِس، اضغطي لمعرفة المعنى")}
          className={`inline-flex items-center gap-1.5 rounded-full border border-[#C9AC92] bg-[#FAF7F2] px-3 py-1 text-xs font-medium text-[#2E2622] ${className}`}
        >
          <DoorCheck className="h-[18px] w-[18px]" />
          {m ? t("مصوّر موثّق من هالِس") : t("مصوّرة موثّقة من هالِس")}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 text-sm" dir={dirOf(getLang())}>
        <p className="mb-2 font-medium">{m ? t("ماذا تعني \"موثّق\"؟") : t("ماذا تعني \"موثّقة\"؟")}</p>
        <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
          {POINTS.map((p) => (
            <li key={p}>{tx(p)}</li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
