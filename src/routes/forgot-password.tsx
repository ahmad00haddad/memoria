import { createFileRoute, Link } from "@tanstack/react-router";
import { emailTypoSuggestion } from "@/lib/form-hints";
import { useState } from "react";
import { Header } from "@/components/site/Header";
import { LightDoor } from "@/components/site/DoorScene";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, CheckCircle2 } from "lucide-react";
import { t, tx } from "@/i18n";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
  head: () => ({
    meta: [
      { title: t("استعادة كلمة المرور | Halesse") },
      { name: "description", content: t("أرسلي رابط استعادة كلمة المرور إلى بريدك الإلكتروني.") },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return toast.error(t("الرجاء إدخال البريد الإلكتروني"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast.error(t("يرجى إدخال بريد إلكتروني صحيح"));
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      return toast.error(t("تعذّر إرسال الرابط. تأكدي من البريد ثم حاولي مجددًا."));
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container-editorial py-12 max-w-md">
        <div className="text-center mb-8">
          <LightDoor className="mx-auto mb-6 w-11" />
          <div className="text-xs uppercase ltr:tracking-[0.3em] text-gold mb-2">{t("استعادة الوصول")}</div>
          <h1 className="font-serif text-4xl">{t("نسيتِ كلمة المرور؟")}</h1>
        </div>
        {sent ? (
          <div className="bg-card border border-border rounded-xl p-6 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-800 dark:text-emerald-300 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              {t("أرسلنا رابط إعادة تعيين كلمة المرور إلى")}{" "}<strong dir="ltr">{tx(email)}</strong>{t(". افتحي الرابط من بريدك لإكمال العملية.")}
            </p>
            <p className="text-xs text-muted-foreground mb-4">{t("لم يصل خلال دقيقة؟ تحقّقي من مجلد الرسائل غير المرغوبة، أو")}{" "}<button onClick={() => setSent(false)} className="text-gold underline">{t("أعيدي الإرسال")}</button>.</p>
            <Link to="/login" className="inline-block bg-charcoal text-ivory px-6 py-2.5 rounded-full hover:opacity-90 dark:bg-gold dark:text-charcoal">{t("العودة لتسجيل الدخول")}</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 bg-card border border-border rounded-xl p-6">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {t("أدخلي بريدكِ الإلكتروني وسنرسل لكِ رابطًا لإعادة تعيين كلمة المرور.")}
            </p>
            <label className="block">
              <span className="text-xs uppercase ltr:tracking-[0.2em] text-muted-foreground">{t("البريد الإلكتروني")}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                dir="ltr"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-gold/60"
              />
              {emailTypoSuggestion(email) && (
                <button type="button" onClick={() => setEmail(emailTypoSuggestion(email)!)} className="mt-1 text-xs text-gold hover:underline">
                  {t("هل تقصدين")}{" "}<span dir="ltr">{emailTypoSuggestion(email)}</span>{t("؟")}
                </button>
              )}
            </label>
            <button disabled={loading} className="w-full bg-charcoal text-ivory py-3 rounded-full hover:opacity-90 dark:bg-gold dark:text-charcoal disabled:opacity-60 inline-flex items-center justify-center gap-2">
              <Mail className="h-4 w-4" />
              {loading ? t("جاري الإرسال…") : t("إرسال رابط الاستعادة")}
            </button>
            <p className="text-sm text-center text-muted-foreground">
              {t("تذكّرتِ كلمة المرور؟")}{" "}<Link to="/login" className="text-gold underline">{t("تسجيل الدخول")}</Link>
            </p>
          </form>
        )}
      </div>
      <Footer />
    </div>
  );
}