import { useEffect, useState } from "react";
import { getLang, locale, t } from "@/i18n";
import { countdown, type OfferView } from "@/lib/promotions";

export type OfferClock = { serverNow: string; receivedAt: number };

function Countdown({ endsAt, clock }: { endsAt: string; clock: OfferClock }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = countdown(endsAt, clock.serverNow, clock.receivedAt, now);
  const units: [number, string][] = [
    [left.days, t("يوم")],
    [left.hours, t("ساعة")],
    [left.minutes, t("دقيقة")],
    [left.seconds, t("ثانية")],
  ];
  return (
    <span className="mt-2 flex gap-3 text-center tabular-nums" role="timer">
      {units.map(([value, label]) => (
        <span key={label} className="block">
          <span className="block text-base font-semibold">{String(value).padStart(2, "0")}</span>
          <span className="block text-[10px] text-muted-foreground">{label}</span>
        </span>
      ))}
    </span>
  );
}

// عرض سعر ترويجي: الأصلي مشطوباً، الجديد، التوفير، العدّاد وتاريخ الانتهاء.
// spans فقط: يُستخدم أيضاً داخل أزرار اختيار الباقة.
export function PromoPrice({ offer, clock, per, compact = false }: {
  offer: OfferView;
  clock: OfferClock;
  per: string;
  compact?: boolean;
}) {
  const english = getLang() === "en";
  const title = english ? offer.titleEn || "Special offer" : offer.titleAr;
  const description = english ? offer.descriptionEn : offer.descriptionAr;
  const ends = new Date(offer.endsAt).toLocaleString(locale(), { timeZone: "Asia/Amman", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

  return (
    <span className="my-3 block">
      <span className="inline-block rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[11px] font-medium text-gold">
        {t("لفترة محدودة")}
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">{title}</span>
      <span className={`block font-serif tabular-nums ${compact ? "text-3xl" : "text-4xl"} mt-1`}>
        <span className="me-2 inline-block text-xl text-muted-foreground line-through decoration-gold/70">{offer.base}</span>
        <bdi>{offer.final}</bdi> <span className={`font-sans ${compact ? "text-sm" : "text-xl"}`}>{t("د.أ")}</span>{" "}
        <span className="text-sm font-sans text-muted-foreground">{per}</span>
      </span>
      <span className="mt-1 block text-xs font-medium text-gold">{t("توفّرين {0} د.أ", [offer.discount])}</span>
      {!compact && description && <span className="mt-1 block text-xs text-muted-foreground">{description}</span>}
      <Countdown endsAt={offer.endsAt} clock={clock} />
      <span className="mt-1 block text-[11px] text-muted-foreground">{t("ينتهي {0} بتوقيت عمّان", [ends])}</span>
      {offer.newOnly && <span className="mt-1 block text-[11px] text-muted-foreground">{t("للمشتركات الجديدات")}</span>}
      <span className="mt-1 block text-[11px] text-muted-foreground">{t("سعر هذه الدفعة فقط، والتجديد بالسعر العادي")}</span>
    </span>
  );
}
