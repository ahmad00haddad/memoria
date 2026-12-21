import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle } from "lucide-react";
import { joinWaitlist } from "@/lib/waitlist.functions";
import { JORDAN_CITIES, sameCity } from "@/lib/cities";
import { jordanToday } from "@/lib/validation";
import { t, tx } from "@/i18n";

const field = "w-full rounded-sm border border-border bg-background px-3 py-2.5 text-sm text-foreground";

/** يظهر حين لا نتائج: العروس تترك مدينتها وتاريخها ونتابعها يدوياً. */
export function WaitlistForm({ city, date }: { city?: string; date?: string }) {
  const join = useServerFn(joinWaitlist);
  const [f, setF] = useState({ name: "", phone: "", city: JORDAN_CITIES.find((c) => sameCity(c, city)) ?? "", date: date ?? "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await join({ data: f });
      setDone(true);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : t("تعذّر الحفظ الآن. حاولي بعد قليل."));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div role="status" className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 text-center">
        <CheckCircle className="mx-auto mb-3 h-8 w-8 text-gold" />
        <p className="text-sm">{t("وصلنا طلبكِ. نراسلكِ على واتساب إذا توفّرت مصوّرة تناسبكِ.")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-3 rounded-2xl border border-border bg-card p-5 text-start sm:p-6">
      <h2 className="font-serif text-2xl">{t("اتركي مدينتكِ وتاريخكِ")}</h2>
      <p className="text-sm text-muted-foreground">{t("ما زلنا نضيف المصوّرات. نراسلكِ على واتساب إذا توفّرت مصوّرة تناسبكِ.")}</p>
      <label className="block text-sm">{t("الاسم")}
        <input required maxLength={120} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={`mt-1 ${field}`} />
      </label>
      <label className="block text-sm">{t("رقم الجوال (واتساب)")}
        <input required type="tel" dir="ltr" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={`mt-1 ${field}`} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">{t("المدينة")}
          <select required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className={`mt-1 ${field}`}>
            <option value="">{t("اختاري المدينة")}</option>
            {JORDAN_CITIES.map((c) => <option key={c} value={c}>{tx(c)}</option>)}
          </select>
        </label>
        <label className="block text-sm">{t("تاريخ العرس")}
          <input type="date" min={jordanToday()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={`mt-1 ${field}`} />
        </label>
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{tx(err)}</p>}
      <button type="submit" disabled={busy} className="w-full rounded-full bg-charcoal py-3 text-sm text-ivory hover:opacity-90 disabled:opacity-60 dark:bg-gold dark:text-charcoal">
        {busy ? t("نحفظ…") : t("أخبروني عند توفّر مصوّرة")}
      </button>
    </form>
  );
}
