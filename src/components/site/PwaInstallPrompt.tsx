import { useState, useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X, Share } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { t } from "@/i18n";

function wasDismissed() {
  try { return !!localStorage.getItem("pwa_prompt_dismissed"); } catch { return true; }
}

// اللحظة الصحيحة فقط (لا عند أول دخول): العروس بعد الحجز (صفحة المتابعة)،
// والمصوّرة في لوحتها بعد نشر صفحتها أو وصول أول طلب.
function rightMoment() {
  const p = window.location.pathname;
  if (p.startsWith("/track/")) return true;
  if (p === "/dashboard" || p === "/dashboard/") {
    try {
      const d = JSON.parse(localStorage.getItem("memoria-home:v1") || "null")?.data;
      const st = d?.stats ?? {};
      return !!d?.profile?.is_published || (st.confirmed ?? 0) + (st.pending ?? 0) + (st.completed ?? 0) > 0;
    } catch { return false; }
  }
  return false;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [show, setShow] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true); // Default true so it doesn't flash before checking
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // الحدث قد يصل في صفحة أخرى: نعيد الفحص عند كل انتقال
  useEffect(() => {
    if (isStandalone || show || wasDismissed()) return;
    if ((deferredPrompt || isIOS) && rightMoment()) {
      const id = setTimeout(() => setShow(true), 2500);
      return () => clearTimeout(id);
    }
  }, [pathname, deferredPrompt, isIOS, isStandalone, show]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check if already installed
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    if (standalone) return;

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(ios);

    // If it's iOS and not standalone, we can just show the prompt after a delay
    if (ios) {
      const timer = setTimeout(() => {
        // Only show if user hasn't dismissed it recently
        if (!wasDismissed() && rightMoment()) setShow(true);
      }, 3000);
      return () => clearTimeout(timer);
    }

    // Android/Chrome install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!wasDismissed() && rightMoment()) setShow(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    }
    // سواء ثبّتت أو رفضت — لا نعيد إظهار الشريط مرة أخرى
    handleDismiss();
  };

  const handleDismiss = () => {
    setShow(false);
    try { localStorage.setItem("pwa_prompt_dismissed", "true"); } catch { /* ignore */ }
  };

  if (isStandalone || !show) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-[72px] sm:bottom-6 end-4 start-4 z-50 bg-charcoal text-ivory rounded-lg p-4 shadow-elegant flex items-center justify-between gap-3"
        >
          <img src="/favicon-dark.svg" alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
          <div className="flex-1">
            <h2 className="font-serif text-sm font-bold">
              {t("أضيفي هالِس لهاتفك")}
            </h2>
            {isIOS ? (
              <p className="text-[11px] text-ivory/80 mt-1 leading-tight flex items-center gap-1 flex-wrap">
                {t("لأفضل تجربة، اضغطي على زر")}{" "}<Share className="h-3 w-3 inline" />{" "}{t("ثم")}{" "}<span className="font-bold">{t("إضافة للشاشة الرئيسية ➕")}</span>
              </p>
            ) : (
              <p className="text-[11px] text-ivory/80 mt-1 leading-tight">
                {t("احصلي على التطبيق لتجربة أسرع وإشعارات فورية.")}
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {!isIOS && (
              <button
                onClick={handleInstall}
                className="bg-gold text-charcoal px-3 py-1.5 rounded-md text-xs font-medium hover:bg-gold/90 transition-colors"
              >
                {t("تثبيت")}
              </button>
            )}
            <button
              onClick={handleDismiss}
              className="p-1 text-ivory/60 hover:text-ivory bg-ivory/10 rounded-full"
              aria-label={t("إغلاق")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
