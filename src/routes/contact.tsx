import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Mail, MessageCircle, Clock, MapPin, CheckCircle } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { sendContactMessage } from "@/lib/contact.functions";
import { SUPPORT_WHATSAPP_LABEL, SUPPORT_WHATSAPP_URL } from "@/lib/support";
import { t, tx } from "@/i18n";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: t("تواصلي معنا — Memoria · ميموريا") },
      { name: "description", content: t("فريق ميموريا هنا للمساعدة في الحجوزات، الاشتراكات، والاستفسارات. أرسلي رسالتك وسنردّ خلال يومي عمل.") },
      { property: "og:title", content: t("تواصلي معنا — Memoria · ميموريا") },
      { property: "og:description", content: t("بريد الدعم، ساعات الرد، ونموذج تواصل سريع.") },
      { property: "og:url", content: "https://memoria-production.ahmad000haddad.workers.dev/contact" },
    ],
    links: [{ rel: "canonical", href: "https://memoria-production.ahmad000haddad.workers.dev/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const sendFn = useServerFn(sendContactMessage);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);

    const fd = new FormData(e.currentTarget);
    const name = (fd.get("name") as string || "").trim();
    const email = (fd.get("email") as string || "").trim();
    const phone = (fd.get("phone") as string || "").trim();
    const message = (fd.get("message") as string || "").trim();

    if (!name || !email || !message) {
      toast.error(t("يرجى تعبئة جميع الحقول المطلوبة"));
      setSubmitting(false);
      return;
    }

    try {
      await sendFn({ data: { name, email, phone, message } });

      setSent(true);
      toast.success(t("تم إرسال رسالتك بنجاح! سنردّ عليكِ خلال يومي عمل."));
    } catch (err: any) {
      console.error("[contact] failed to save message:", err);
      if (String(err?.message ?? "").includes("محاولات كثيرة")) { toast.error(String(err.message)); return; }
      // Fallback: open mailto if DB fails
      const subject = encodeURIComponent(t("[ميموريا] رسالة من {0}", [name]));
      const body = encodeURIComponent(t("الاسم: {0} البريد: {1} الهاتف: {2} {3}", [name, email, phone || "—", message]));
      window.location.href = `mailto:ahmad000haddad@gmail.com?subject=${subject}&body=${body}`;
      toast.error(t("حدث خطأ — تم فتح بريدك كبديل."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container-editorial py-8 sm:py-16">
        <div className="text-xs uppercase ltr:tracking-[0.3em] text-gold mb-2">{t("تواصلي معنا")}</div>
        <h1 className="font-serif text-4xl sm:text-5xl mb-6 sm:mb-4">{t("نحن هنا للمساعدة")}</h1>
        <p className="hidden sm:block text-muted-foreground mb-10 max-w-2xl">
          {t("سواء كنتِ عروساً تبحثين عن مصوّرة، أو مصوّرة تريدين الانضمام، أو لديكِ ملاحظة على المنصّة — يسعدنا سماع منكِ.")}
        </p>

        <div className="grid gap-8 sm:gap-10 lg:grid-cols-2">
          {/* على الهاتف: النموذج أولاً، ثم البريد وساعات الرد فقط */}
          <div className="space-y-4 sm:space-y-6 max-sm:order-2">
            <Item icon={MessageCircle} label={t("واتساب")}>
              <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-gold">
                {SUPPORT_WHATSAPP_LABEL}
              </a>
            </Item>
            <Item icon={Mail} label={t("البريد الإلكتروني")}>
              <a href="mailto:ahmad000haddad@gmail.com" className="hover:text-gold">
                ahmad000haddad@gmail.com
              </a>
            </Item>
            <Item icon={Clock} label={t("ساعات الرد")}>
              {t("السبت – الخميس · 9 صباحاً – 8 مساءً (بتوقيت الأردن). نردّ خلال يومي عمل.")}
            </Item>
            <Item icon={MapPin} label={t("المقرّ")} className="hidden sm:flex">
              {t("إربد، المملكة الأردنية الهاشمية")}
            </Item>
            <Item icon={MessageCircle} label={t("نوع الاستفسارات")} className="hidden sm:flex">
              {t("مشاكل الحجز · الاشتراكات · إبلاغ عن مصوّرة · اقتراحات لتحسين المنصّة")}
            </Item>
          </div>

          {sent ? (
            <div className="rounded-xl border border-border/60 bg-card p-8 flex flex-col items-center justify-center text-center gap-4">
              <CheckCircle className="h-12 w-12 text-emerald-700 dark:text-emerald-300 animate-pop check-draw" />
              <h2 className="font-serif text-2xl">{t("تم إرسال رسالتك!")}</h2>
              <p className="text-muted-foreground text-sm">
                {t("وصلت رسالتك بنجاح. سنتواصل معكِ على البريد الإلكتروني خلال يومي عمل.")}
              </p>
              <button
                onClick={() => setSent(false)}
                className="text-xs text-muted-foreground hover:text-foreground underline mt-2"
              >
                {t("إرسال رسالة أخرى")}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="rounded-xl border border-border/60 bg-card p-4 sm:p-6 space-y-4">
              <h2 className="font-serif text-2xl">{t("أرسلي رسالة")}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field name="name" label={t("الاسم")} required />
                <Field name="phone" label={t("الهاتف (اختياري)")} type="tel" />
              </div>
              <Field name="email" label={t("البريد الإلكتروني")} type="email" required />
              <div>
                <label htmlFor="contact-message" className="text-sm mb-1 block">{t("الرسالة")}</label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={4}
                  className="w-full rounded-md border border-border/60 bg-background px-3 py-2 text-sm resize-none"
                  placeholder={t("اكتبي رسالتك هنا...")}
                />
              </div>
              <button
                disabled={submitting}
                type="submit"
                className="w-full rounded-md bg-primary text-primary-foreground py-2 text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {submitting ? t("جاري الإرسال...") : t("إرسال الرسالة")}
              </button>
              <p className="text-xs text-muted-foreground">
                {t("رسالتك ستصلنا مباشرة وستُحفظ بشكل آمن. لن يتم مشاركة بياناتك مع أي طرف آخر.")}
              </p>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Item({ icon: Icon, label, children, className = "flex" }: { icon: typeof Mail; label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`gap-4 ${className}`}>
      <div className="shrink-0 grid h-10 w-10 place-items-center rounded-md bg-secondary">
        <Icon className="h-4 w-4 text-gold" />
      </div>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <div className="text-xs uppercase ltr:tracking-[0.2em] text-muted-foreground mb-1">{tx(label)}</div>
        <div className="text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

function Field({ name, label, type = "text", required }: { name: string; label: string; type?: string; required?: boolean }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm mb-1 block">{tx(label)}</label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        className="w-full rounded-md border border-border/60 bg-background px-3 py-2 text-sm"
      />
    </div>
  );
}