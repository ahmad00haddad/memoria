import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { passwordStrength } from "@/lib/form-hints";
import { useEffect, useState } from "react";
import { Header } from "@/components/site/Header";
import { LightDoor } from "@/components/site/DoorScene";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { t, tx } from "@/i18n";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [
      { title: t("إعادة تعيين كلمة المرور | Halesse") },
      { name: "description", content: t("اختاري كلمة مرور جديدة لحسابكِ.") },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function ResetPasswordPage() {
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // After clicking the email link, Supabase establishes a recovery session.
    supabase.auth.getSession().then(({ data }) => {
      setReady(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast.error(t("كلمة المرور يجب أن تكون 8 أحرف على الأقل"));
    if (password !== confirm) return toast.error(t("تأكيد كلمة المرور لا يطابق"));
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(t("تعذّر تحديث كلمة المرور. الرابط ربما انتهت صلاحيته."));
    toast.success(t("تم تحديث كلمة المرور"));
    nav({ to: "/dashboard", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container-editorial py-12 max-w-md">
        <div className="text-center mb-8">
          <LightDoor className="mx-auto mb-6 w-11" />
          <div className="text-xs uppercase ltr:tracking-[0.3em] text-gold mb-2">{t("استعادة الوصول")}</div>
          <h1 className="font-serif text-4xl">{t("إعادة تعيين كلمة المرور")}</h1>
        </div>
        {!ready ? (
          <div className="bg-card border border-border rounded-xl p-6 shadow-soft text-center text-sm text-muted-foreground">
            {t("هذا الرابط غير صالح أو انتهت صلاحيته.")}{" "}<Link to="/forgot-password" className="text-gold underline">{t("اطلبي رابطًا جديدًا")}</Link>.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4 bg-card border border-border rounded-xl p-6 shadow-soft">
            <label className="block">
              <span className="text-xs uppercase ltr:tracking-[0.2em] text-muted-foreground">{t("كلمة المرور الجديدة")}</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password"
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-gold/60" />
              {password && (
                <span className="mt-2 block">
                  <span className="flex gap-1" aria-hidden>
                    {[0, 1, 2].map((i) => (
                      <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < passwordStrength(password).score ? (passwordStrength(password).score === 1 ? "bg-destructive" : passwordStrength(password).score === 2 ? "bg-amber-500" : "bg-emerald-500") : "bg-secondary"}`} />
                    ))}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{tx(passwordStrength(password).hint)}</span>
                </span>
              )}
            </label>
            <label className="block">
              <span className="text-xs uppercase ltr:tracking-[0.2em] text-muted-foreground">{t("تأكيد كلمة المرور")}</span>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} autoComplete="new-password"
                className={`mt-1 w-full rounded-md border bg-background px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-gold/60 ${confirm && confirm !== password ? "border-destructive" : "border-input"}`} />
              {confirm && <span className={`mt-1 block text-xs ${confirm === password ? "text-emerald-800 dark:text-emerald-300" : "text-destructive"}`}>{confirm === password ? t("متطابقتان ✓") : t("لا تطابق كلمة المرور")}</span>}
            </label>
            <button disabled={loading} className="w-full bg-charcoal text-ivory py-3 rounded-full hover:opacity-90 dark:bg-gold dark:text-charcoal disabled:opacity-60">
              {loading ? t("جاري الحفظ…") : t("تحديث كلمة المرور")}
            </button>
          </form>
        )}
      </div>
      <Footer />
    </div>
  );
}