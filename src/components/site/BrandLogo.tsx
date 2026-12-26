import { getLang, t } from "@/i18n";

// اللوجو بمقاس الهيدر: الرمز الصغير (48 بكسل ونزول) والاسم المرسوم لأقل من 160 بكسل، من docs/brand/halesse.
// كل ملف بنسختين لأن الوضع الليلي صنف على الصفحة، مش إعداد الجهاز.
export function BrandLogo({ className = "" }: { className?: string }) {
  const word = getLang() === "ar" ? "/brand/wordmark-ar-small" : "/brand/wordmark-en-plain";
  const size = getLang() === "ar" ? "h-8" : "h-7";
  return (
    <span role="img" aria-label={t("هالِس")} className={`inline-flex items-center gap-2 ${className}`}>
      {/* favicon.svg نفسه مرسوماً هنا، حتى ينفتح بابه عند المرور عليه */}
      <svg viewBox="0 0 512 512" aria-hidden className="logo-mark h-8 w-8 text-[#2E2622] dark:text-[#FAF7F2]">
        <g transform="translate(-33.14 -17.40) scale(1.0680)">
          <path className="logo-light fill-[#8A6A54] dark:fill-[#C9AC92]" d="M138 270a50 50 0 0 1 100 0V296C238 390 330 440 480 470H138z" />
          <path fill="none" stroke="currentColor" strokeWidth="44" strokeLinecap="round" d="M70 60V448M70 268a118 118 0 0 1 236 0V296" />
        </g>
      </svg>
      <img src={`${word}-light.svg`} alt="" className={`${size} w-auto dark:hidden`} />
      <img src={`${word}-dark.svg`} alt="" className={`${size} hidden w-auto dark:block`} />
    </span>
  );
}
