import { getLang, t } from "@/i18n";

// اللوجو بمقاس الهيدر: الرمز الصغير (48 بكسل ونزول) والاسم المرسوم لأقل من 160 بكسل، من docs/brand/halesse.
// كل ملف بنسختين لأن الوضع الليلي صنف على الصفحة، مش إعداد الجهاز.
export function BrandLogo({ className = "" }: { className?: string }) {
  const word = getLang() === "ar" ? "/brand/wordmark-ar-small" : "/brand/wordmark-en-plain";
  const size = getLang() === "ar" ? "h-8" : "h-7";
  return (
    <span role="img" aria-label={t("هالِس")} className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 dark:hidden" />
      <img src="/favicon-dark.svg" alt="" width={32} height={32} className="hidden h-8 w-8 dark:block" />
      <img src={`${word}-light.svg`} alt="" className={`${size} w-auto dark:hidden`} />
      <img src={`${word}-dark.svg`} alt="" className={`${size} hidden w-auto dark:block`} />
    </span>
  );
}
