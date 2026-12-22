import { Link } from "@tanstack/react-router";
import { LangToggle } from "@/components/site/LangToggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuthState } from "@/hooks/use-auth-state";
import { SUPPORT_WHATSAPP_URL } from "@/lib/support";
import { t, tx } from "@/i18n";

// صفحة المصوّرة علامتها هي: اسمها في الأعلى والأسفل، وMemoria سطر صغير.
export function PhotographerHeader({ name, avatar }: { name: string; avatar?: string | null }) {
  const { isPhotographer } = useAuthState();
  return (
    <header className="border-b border-border/50 bg-background/95 backdrop-blur">
      <div className="container-editorial flex h-16 items-center gap-4">
        <a href="#top" className="flex min-w-0 items-center gap-3">
          {avatar && <img src={avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />}
          <span className="truncate font-serif text-2xl">{tx(name)}</span>
        </a>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          {isPhotographer && <Link to="/dashboard" className="px-2 text-sm hover:text-gold">{t("لوحتي")}</Link>}
          <Link to="/" className="px-2 text-xs text-muted-foreground hover:text-gold">{t("عبر Memoria")}</Link>
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function PhotographerFooter({ name }: { name: string }) {
  const link = "inline-block py-1.5 hover:text-gold";
  return (
    <footer className="mt-12 border-t border-border/60 py-10 text-center text-xs text-muted-foreground sm:mt-20">
      <div className="container-editorial">
        <div className="mb-3 font-serif text-2xl text-foreground">{tx(name)}</div>
        <p className="mx-auto max-w-xl leading-relaxed">{t("الاتفاق والدفع والتسليم بينكِ وبين {0} مباشرة. Memoria أداة حجز فقط، وليست طرفاً في الاتفاق.", [name])}</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3">
          <Link to="/" className={link}>{t("صفحة الحجز عبر Memoria")}</Link>
          <Link to="/terms" className={link}>{t("الشروط والأحكام")}</Link>
          <Link to="/privacy" className={link}>{t("سياسة الخصوصية")}</Link>
          <Link to="/refund-policy" className={link}>{t("سياسة الإلغاء والاسترداد")}</Link>
          <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={link}>{t("دعم الموقع")}</a>
        </div>
      </div>
      {/* مساحة للأشرطة السفلية الثابتة على الهاتف */}
      <div aria-hidden className="h-[calc(5rem+env(safe-area-inset-bottom))] sm:hidden" />
    </footer>
  );
}
