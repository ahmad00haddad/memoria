import { getLang, t } from "@/i18n";

// اللوجو بمقاس الهيدر: الرمز الصغير (48 بكسل ونزول) والاسم المرسوم لأقل من 160 بكسل، من docs/brand/halesse.
// كل ملف بنسختين لأن الوضع الليلي صنف على الصفحة، مش إعداد الجهاز.
export function BrandLogo({ className = "", onDark = false }: { className?: string; onDark?: boolean }) {
  const word = getLang() === "ar" ? "/brand/wordmark-ar-small" : "/brand/wordmark-en-plain";
  const size = getLang() === "ar" ? "h-8" : "h-7";
  if (onDark) return (
    <span role="img" aria-label={t("هالِس")} className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/favicon-dark.svg" alt="" width={32} height={32} className="h-8 w-8" />
      <img src={`${word}-dark.svg`} alt="" className={`${size} w-auto`} />
    </span>
  );
  return (
    <span role="img" aria-label={t("هالِس")} className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 dark:hidden" />
      <img src="/favicon-dark.svg" alt="" width={32} height={32} className="hidden h-8 w-8 dark:block" />
      <img src={`${word}-light.svg`} alt="" className={`${size} w-auto dark:hidden`} />
      <img src={`${word}-dark.svg`} alt="" className={`${size} hidden w-auto dark:block`} />
    </span>
  );
}

/** الرمز نفسه من docs/brand/halesse/logo/mark، مقصوصاً على حدوده: أسفله أرضه، فيقف على أي خط تحته. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="71 50 400 412" aria-hidden className={className}>
      <path fill="#C9AC92" d="M140 262a58 58 0 0 1 116 0V270C256 372 330 440 470 462H140z" />
      <path fill="none" stroke="currentColor" strokeWidth="17" strokeLinecap="round" d="M80 58.5V453.5M80 262a118 118 0 0 1 236 0V292" />
    </svg>
  );
}
