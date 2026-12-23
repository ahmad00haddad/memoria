import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Plus, RefreshCw } from "lucide-react";
import { listPromotionsAdmin, savePromotionAdmin, setPromotionStateAdmin } from "@/lib/promotions.functions";
import type { AdminPromotion, PromoInput, PromoStateAction, PromoStats } from "@/lib/promotions.admin.server";
import { ammanToIso, isoToAmman, promoStatus, targetFor, targetPrice, type PromoStatus } from "@/lib/promotions";
import { PromoPrice } from "@/components/site/PromoPrice";
import { PRICES, TIERS, TIER_NAME, type Period, type Tier } from "@/lib/plans";
import { PageLoader } from "@/components/ui/loading";
import { locale, t, tx } from "@/i18n";

export const Route = createFileRoute("/_authenticated/admin/promotions")({
  component: AdminPromotions,
});

const PERIODS: Period[] = ["monthly", "yearly"];
const field = "w-full border border-border rounded-sm px-3 py-2 text-sm bg-background focus:outline-none focus:ring-1 focus:ring-gold disabled:opacity-50";
const button = "px-3 py-1.5 rounded-sm text-xs border border-border hover:bg-secondary disabled:opacity-40";
const primary = "px-4 py-2 rounded-sm text-sm bg-gold text-charcoal inline-flex items-center gap-1 disabled:opacity-40";

const periodName = (p: Period) => (p === "yearly" ? t("سنوي") : t("شهري"));
const when = (iso: string) =>
  new Date(iso).toLocaleString(locale(), { timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short" });

function AdminPromotions() {
  const [loading, setLoading] = useState(true);
  const [promos, setPromos] = useState<AdminPromotion[]>([]);
  // ساعة الخادم وقت التحميل: منها تُشتق الحالة، لا من ساعة المتصفح.
  const [serverNow, setServerNow] = useState(0);
  const [tab, setTab] = useState<PromoStatus>("active");
  const [editing, setEditing] = useState<AdminPromotion | "new" | null>(null);

  const listFn = useServerFn(listPromotionsAdmin);
  const stateFn = useServerFn(setPromotionStateAdmin);

  const load = async () => {
    try {
      const res = await listFn();
      setPromos(res.promotions as AdminPromotion[]);
      setServerNow(Date.parse(res.serverNow));
    } catch (e: any) {
      toast.error(e.message || t("فشل تحميل العروض"));
    }
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const act = async (p: AdminPromotion, action: PromoStateAction) => {
    const question = {
      pause: t("إيقاف العرض «{0}»؟", [p.internalName]),
      resume: t("استئناف العرض «{0}»؟", [p.internalName]),
      archive: t("أرشفة العرض «{0}»؟ لا يمكن التراجع.", [p.internalName]),
    }[action];
    if (!window.confirm(question)) return;
    try {
      await stateFn({ data: { id: p.id, action } });
      toast.success(t("تم ✓"));
      load();
    } catch (e: any) {
      toast.error(e.message || t("تعذّر تنفيذ الإجراء"));
    }
  };

  if (loading) return <PageLoader />;

  if (editing) {
    return (
      <PromoForm
        promo={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); load(); }}
      />
    );
  }

  const tabs: [PromoStatus, string][] = [
    ["active", t("فعّالة")],
    ["scheduled", t("مجدولة")],
    ["expired", t("منتهية")],
    ["paused", t("موقوفة")],
    ["archived", t("مؤرشفة")],
  ];
  const shown = promos.filter((p) => promoStatus(p, serverNow) === tab);

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="font-serif text-2xl">{t("العروض الترويجية")}</h2>
        <div className="flex items-center gap-3">
          <button onClick={load} className="text-xs inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <RefreshCw className="h-3.5 w-3.5" /> {t("تحديث")}
          </button>
          <button onClick={() => setEditing("new")} className={primary}>
            <Plus className="h-4 w-4" /> {t("عرض جديد")}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {tabs.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`${button} ${tab === key ? "border-gold/30 bg-gold/5 text-gold" : ""}`}>
            {tx(label)} {promos.filter((p) => promoStatus(p, serverNow) === key).length}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-sm border border-border bg-card p-6 text-muted-foreground text-sm">{t("لا توجد عروض هنا.")}</div>
      ) : (
        <div className="space-y-3">
          {shown.map((p) => (
            <article key={p.id} className="rounded-sm border border-border bg-card p-4 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-lg">{p.internalName}</h3>
                <div className="text-xs text-muted-foreground">{t("من {0} إلى {1}", [when(p.startsAt), when(p.endsAt)])}</div>
              </div>
              <div className="text-sm text-muted-foreground">{p.titleAr}</div>
              {p.targets.map((x) => (
                <div key={`${x.tier}:${x.period}`} className="text-sm">
                  {TIER_NAME[x.tier]} · {periodName(x.period)}{" "}
                  <span className="line-through text-muted-foreground">{PRICES[x.tier][x.period]}</span>{" "}
                  <span className="font-semibold text-gold">{x.price} {t("د.أ")}</span>
                </div>
              ))}
              <PromoStatsLine s={p.stats} />
              {p.used && <div className="text-xs text-muted-foreground">{t("له دفعات: أسعاره مقفلة.")}</div>}
              {tab !== "archived" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button className={button} onClick={() => setEditing(p)}>{t("تعديل أو تمديد")}</button>
                  {(tab === "active" || tab === "scheduled") && <button className={button} onClick={() => act(p, "pause")}>{t("إيقاف")}</button>}
                  {tab === "paused" && <button className={button} onClick={() => act(p, "resume")}>{t("استئناف")}</button>}
                  {(tab === "paused" || tab === "expired") && <button className={button} onClick={() => act(p, "archive")}>{t("أرشفة")}</button>}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

// الإيراد قبل رسوم البوابة؛ الاشتراكات والإيراد والخصم من الدفعات المعتمدة فقط.
function PromoStatsLine({ s }: { s: PromoStats }) {
  const rate = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
  const cells: [string, string | number][] = [
    [t("مشاهدات"), s.views],
    [t("زائرات"), s.viewers],
    [t("نقرات"), s.clicks],
    [t("بدء دفع"), s.starts],
    [t("اشتراكات"), s.subscriptions],
    [t("إيراد (د.أ)"), s.revenue],
    [t("إجمالي الخصم (د.أ)"), s.discount],
    [t("تحويل من الزائرات"), rate(s.subscriptions, s.viewers)],
    [t("تحويل من بدء الدفع"), rate(s.subscriptions, s.starts)],
  ];
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs border-t border-border pt-2">
      {cells.map(([label, value]) => (
        <div key={label} className="flex gap-1">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Row = { on: boolean; value: string; url: string; confirmed: boolean };
const keyOf = (tier: Tier, period: Period) => `${tier}:${period}`;

function initialRows(promo: AdminPromotion | null): Record<string, Row> {
  const rows: Record<string, Row> = {};
  for (const tier of TIERS) {
    for (const period of PERIODS) {
      const x = promo && targetFor(promo, tier, period);
      rows[keyOf(tier, period)] = x
        ? { on: true, value: String(x.value), url: x.zbooniUrl, confirmed: true }
        : { on: false, value: "", url: "", confirmed: false };
    }
  }
  return rows;
}

function PromoForm({ promo, onClose, onSaved }: { promo: AdminPromotion | null; onClose: () => void; onSaved: () => void }) {
  const saveFn = useServerFn(savePromotionAdmin);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    internalName: promo?.internalName ?? "",
    titleAr: promo?.titleAr ?? "",
    titleEn: promo?.titleEn ?? "",
    descriptionAr: promo?.descriptionAr ?? "",
    descriptionEn: promo?.descriptionEn ?? "",
    discountType: promo?.discountType ?? ("percent" as PromoInput["discountType"]),
    audience: promo?.audience ?? ("all" as PromoInput["audience"]),
    maxUses: promo ? String(promo.maxUsesPerUser ?? "") : "1",
    startsAt: promo ? isoToAmman(promo.startsAt) : "",
    endsAt: promo ? isoToAmman(promo.endsAt) : "",
  });
  const [rows, setRows] = useState(() => initialRows(promo));
  const locked = !!promo?.used;

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const setRow = (key: string, patch: Partial<Row>) => setRows((r) => ({ ...r, [key]: { ...r[key], ...patch } }));
  // تغيير النوع يغيّر كل الأسعار: يلزم تأكيد مطابقة زبوني من جديد.
  const setType = (discountType: PromoInput["discountType"]) => {
    set({ discountType });
    setRows((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { ...v, confirmed: false }])));
  };

  const targets = TIERS.flatMap((tier) => PERIODS.map((period) => ({ tier, period, row: rows[keyOf(tier, period)] })))
    .filter((x) => x.row.on);
  const ready =
    !!form.internalName.trim() &&
    !!form.titleAr.trim() &&
    !!ammanToIso(form.startsAt) &&
    !!ammanToIso(form.endsAt) &&
    targets.length > 0 &&
    targets.every((x) => x.row.confirmed && x.row.url.trim() && targetPrice(PRICES[x.tier][x.period], form.discountType, Number(x.row.value)) !== null);

  // معاينة البطاقة كما ستظهر، لأول هدف سعره صالح.
  const previewTarget = targets.find((x) => targetPrice(PRICES[x.tier][x.period], form.discountType, Number(x.row.value)) !== null);
  const previewEnds = ammanToIso(form.endsAt);

  const submit = async (paused: boolean) => {
    setSaving(true);
    try {
      const data: PromoInput = {
        ...form,
        id: promo?.id ?? null,
        maxUses: form.maxUses.trim() ? Number(form.maxUses) : null,
        startsAt: ammanToIso(form.startsAt),
        endsAt: ammanToIso(form.endsAt),
        paused,
        targets: targets.map((x) => ({ tier: x.tier, period: x.period, value: Number(x.row.value), zbooniUrl: x.row.url.trim() })),
      };
      await saveFn({ data });
      toast.success(t("تم حفظ العرض ✓"));
      onSaved();
    } catch (e: any) {
      toast.error(e.message || t("فشل حفظ العرض"));
    }
    setSaving(false);
  };

  const label = (title: string, node: React.ReactNode) => (
    <label className="block space-y-1">
      <span className="text-xs text-muted-foreground">{tx(title)}</span>
      {tx(node)}
    </label>
  );

  return (
    <section className="max-w-3xl space-y-4">
      <h2 className="font-serif text-2xl">{promo ? t("تعديل العرض") : t("عرض جديد")}</h2>
      {locked && (
        <div className="rounded-sm border border-gold/30 bg-gold/5 p-3 text-sm">
          {t("هذا العرض له دفعات: النوع والباقات والقيم مقفلة. يمكن تعديل النصوص والرابط والجمهور والحد والمواعيد.")}
        </div>
      )}

      {label(t("الاسم الداخلي (لا يظهر للمشتركات)"), <input className={field} maxLength={120} value={form.internalName} onChange={(e) => set({ internalName: e.target.value })} />)}
      <div className="grid sm:grid-cols-2 gap-3">
        {label(t("العنوان بالعربية"), <input className={field} dir="rtl" maxLength={120} value={form.titleAr} onChange={(e) => set({ titleAr: e.target.value })} />)}
        {label(t("العنوان بالإنجليزية (اختياري)"), <input className={field} dir="ltr" maxLength={120} value={form.titleEn} onChange={(e) => set({ titleEn: e.target.value })} />)}
        {label(t("الوصف بالعربية (اختياري)"), <textarea className={field} dir="rtl" maxLength={400} value={form.descriptionAr} onChange={(e) => set({ descriptionAr: e.target.value })} />)}
        {label(t("الوصف بالإنجليزية (اختياري)"), <textarea className={field} dir="ltr" maxLength={400} value={form.descriptionEn} onChange={(e) => set({ descriptionEn: e.target.value })} />)}
      </div>

      {label(t("نوع الخصم"),
        <select className={field} disabled={locked} value={form.discountType} onChange={(e) => setType(e.target.value as PromoInput["discountType"])}>
          <option value="percent">{t("نسبة مئوية")}</option>
          <option value="fixed">{t("مبلغ ثابت يُخصم")}</option>
          <option value="price">{t("سعر ترويجي محدد")}</option>
        </select>,
      )}
      <p className="text-xs text-muted-foreground">{t("الخصم للدفعة المشتراة فقط (أول دورة)، ولا يغيّر سعر التجديد.")}</p>

      <div className="space-y-3">
        {TIERS.flatMap((tier) => PERIODS.map((period) => {
          const key = keyOf(tier, period);
          const row = rows[key];
          const base = PRICES[tier][period];
          const price = targetPrice(base, form.discountType, Number(row.value));
          return (
            <div key={key} className="rounded-sm border border-border bg-card p-3 space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" disabled={locked} checked={row.on} onChange={(e) => setRow(key, { on: e.target.checked })} />
                {TIER_NAME[tier]} · {periodName(period)} — {base} {t("د.أ")}
              </label>
              {row.on && (
                <>
                  <div className="grid sm:grid-cols-[8rem_1fr] gap-2">
                    <input
                      className={field} type="number" min="0" step="0.001" disabled={locked} value={row.value}
                      placeholder={form.discountType === "percent" ? "%" : t("د.أ")}
                      onChange={(e) => setRow(key, { value: e.target.value, confirmed: false })}
                    />
                    <input
                      className={field} dir="ltr" value={row.url} placeholder="https://….zbooni.com/products/…"
                      onChange={(e) => setRow(key, { url: e.target.value, confirmed: false })}
                    />
                  </div>
                  {price === null ? (
                    <div className="text-xs text-destructive">{t("أدخلي قيمة تعطي سعراً أقل من الأساسي")}</div>
                  ) : (
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={row.confirmed} onChange={(e) => setRow(key, { confirmed: e.target.checked })} />
                      {t("تأكدت أن سعر منتج زبوني = {0} د.أ", [price])}
                    </label>
                  )}
                </>
              )}
            </div>
          );
        }))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {label(t("الجمهور"),
          <select className={field} value={form.audience} onChange={(e) => set({ audience: e.target.value as PromoInput["audience"] })}>
            <option value="all">{t("الجميع")}</option>
            <option value="new">{t("الجديدات فقط (بلا دفعة معتمدة)")}</option>
            <option value="existing">{t("المشتركات الحاليات فقط")}</option>
          </select>,
        )}
        {label(t("مرات الاستخدام لكل مشتركة (فارغ = بلا حد)"), <input className={field} type="number" min="1" step="1" value={form.maxUses} onChange={(e) => set({ maxUses: e.target.value })} />)}
        {label(t("البداية (توقيت عمّان)"), <input className={field} type="datetime-local" value={form.startsAt} onChange={(e) => set({ startsAt: e.target.value })} />)}
        {label(t("النهاية (توقيت عمّان)"), <input className={field} type="datetime-local" value={form.endsAt} onChange={(e) => set({ endsAt: e.target.value })} />)}
      </div>

      {previewTarget && previewEnds && (() => {
        const base = PRICES[previewTarget.tier][previewTarget.period];
        const final = targetPrice(base, form.discountType, Number(previewTarget.row.value))!;
        const now = Date.now();
        return (
          <div className="rounded-sm border border-border bg-card p-4">
            <div className="text-xs text-muted-foreground">{t("معاينة")} · {TIER_NAME[previewTarget.tier]} · {periodName(previewTarget.period)}</div>
            <PromoPrice
              offer={{
                promotionId: "",
                tier: previewTarget.tier, period: previewTarget.period, base, final,
                discount: Math.round((base - final) * 1000) / 1000, endsAt: previewEnds,
                titleAr: form.titleAr, titleEn: form.titleEn || null,
                descriptionAr: form.descriptionAr, descriptionEn: form.descriptionEn || null,
                newOnly: form.audience === "new",
              }}
              clock={{ serverNow: new Date(now).toISOString(), receivedAt: now }}
              per={previewTarget.period === "yearly" ? t("/ سنة") : t("/ شهر")}
            />
          </div>
        );
      })()}

      <div className="flex flex-wrap gap-2 pt-2">
        <button className={primary} disabled={!ready || saving} onClick={() => submit(false)}>{t("حفظ")}</button>
        {!promo && <button className={button} disabled={!ready || saving} onClick={() => submit(true)}>{t("حفظ موقوفاً")}</button>}
        <button className={button} disabled={saving} onClick={onClose}>{t("إلغاء")}</button>
      </div>
    </section>
  );
}
