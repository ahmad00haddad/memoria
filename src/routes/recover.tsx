import { friendlyError } from "@/lib/friendlyErrors";
import { createFileRoute, Link } from '@tanstack/react-router'
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Header } from "@/components/site/Header";
import { LightDoor } from "@/components/site/DoorScene";
import { Footer } from "@/components/site/Footer";
import { toast } from "sonner";
import { recoverTrackingLinks } from "@/lib/recover.functions";
import { t } from "@/i18n";

export const Route = createFileRoute("/recover")({
  head: () => ({
    meta: [
      { title: t("استرداد رابط الحجز — Halesse") },
      { name: "description", content: t("استعيدي روابط تتبع حجوزاتك على منصة هالِس.") },
    ],
  }),
  component: RecoverPage,
});

function RecoverPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  
  const recoverFn = useServerFn(recoverTrackingLinks);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const val = String(fd.get("contact") ?? "").trim();
    
    if (!val) {
      setErr(t("يرجى إدخال البريد الإلكتروني أو رقم الهاتف."));
      return;
    }
    
    setErr(null);
    setLoading(true);
    
    try {
      await recoverFn({ data: { emailOrPhone: val } });
      // نظهر نجاحاً في كل الحالات لأسباب أمنية
      setSuccess(true);
    } catch (error: any) {
      setErr(error.message || t("حدث خطأ غير متوقع."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container-editorial py-12 max-w-md">
        <div className="text-center mb-8">
          <LightDoor className="mx-auto mb-6 w-11" />
          <div className="text-xs uppercase ltr:tracking-[0.2em] text-gold mb-2">{t("استرداد الحجز")}</div>
          <h1 className="font-serif text-4xl">{t("أضعتِ رابط التتبع؟")}</h1>
          <p className="text-muted-foreground mt-4 text-sm leading-relaxed">
            {t("لا تقلقي. أدخلي البريد الإلكتروني أو رقم الهاتف الذي حجزتِ به، وسنرسل لك روابط تتبع جميع حجوزاتك النشطة.")}
          </p>
        </div>
        
        {success ? (
          <div className="bg-emerald-600/10 dark:bg-emerald-500/10 border border-emerald-600/25 dark:border-emerald-500/20 rounded-xl p-6 text-center space-y-4">
            <h3 className="font-serif text-emerald-800 dark:text-emerald-300 text-xl">{t("تم استلام طلبك")}</h3>
            <p className="text-sm text-emerald-800 dark:text-emerald-300">
              {t("إذا كان هذا الحساب مسجلاً لدينا ويحتوي على حجوزات نشطة، ستصلك رسالة قريباً تحتوي على روابط التتبع الخاصة بك.")}
            </p>
            <Link to="/" className="inline-block w-full bg-primary text-primary-foreground py-3 rounded-full hover:opacity-90 mt-4 text-sm">
              {t("العودة للرئيسية")}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 bg-card border border-border rounded-xl p-6 shadow-soft">
            <label className="block">
              <span className="text-xs uppercase ltr:tracking-[0.2em] text-muted-foreground">{t("البريد الإلكتروني أو الهاتف")}</span>
              <input
                name="contact"
                type="text"
                placeholder={t("user@example.com أو 079XXXXXXX")}
                required
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-end direction-ltr focus:outline-none focus:ring-2 focus:ring-gold/60"
              />
            </label>
            
            {err && <p className="text-sm text-destructive">{friendlyError(err)}</p>}
            
            <button disabled={loading} className="w-full bg-primary text-primary-foreground py-3 rounded-full hover:opacity-90 disabled:opacity-60">
              {loading ? t("جاري الإرسال…") : t("أرسل لي روابط التتبع")}
            </button>
            
            <p className="text-xs text-center text-muted-foreground mt-4">
              {t("هل تواجهين مشكلة؟ تواصلي مع")}{" "}<a href="mailto:ahmad000haddad@gmail.com" className="underline">{t("الدعم الفني")}</a>.
            </p>
          </form>
        )}
      </div>
      <Footer />
    </div>
  );
}
