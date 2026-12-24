import { useEffect, useState } from "react";
import { Bell, Share, X } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { g } from "@/hooks/use-gender";
import { t } from "@/i18n";
import { pushSupported, subscribePushDetailed } from "@/lib/push-client";
import { sendTestPush } from "@/lib/push.functions";
import { isIosUA } from "@/lib/push-message";
import { currentUidSync } from "@/lib/page-cache";

// مفتاح الإغلاق لكل مستخدم: إغلاق حساب سابق على نفس المتصفح لا يخفي البطاقة عن الحساب التالي
const KEY_BASE = "memoria_push_optin_dismissed";
const dismissKey = () => `${KEY_BASE}:${currentUidSync() ?? ""}`;

/**
 * بطاقة تفعيل إشعارات الهاتف (لا تظهر على الكمبيوتر).
 * always: في صفحة الإشعارات تظهر حتى لو أُغلقت سابقاً، وتشرح ما العمل إن كان الإذن مرفوضاً.
 */
export function PushOptIn({ always = false, general = false }: { always?: boolean; /** نص عام للأدمن والعروس */ general?: boolean }) {
  const testFn = useServerFn(sendTestPush);
  const [state, setState] = useState<"hidden" | "ask" | "busy" | "install" | "denied">("hidden");

  useEffect(() => {
    const dismissed = () => { try { return !always && !!localStorage.getItem(dismissKey()); } catch { return false; } };
    if (!pushSupported()) {
      // iPhone يسمح بالإشعارات فقط بعد إضافة التطبيق للشاشة الرئيسية
      const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
      if (isIosUA(navigator.userAgent) && !installed && !dismissed()) setState("install");
      return;
    }
    // أذنت سابقاً لكن الاشتراك لم يُحفظ (مثل Brave): تعود البطاقة لتعيد المحاولة
    if (Notification.permission === "granted") { subscribePushDetailed().then((r) => { if (!r.ok) setState("ask"); }); return; }
    if (Notification.permission === "denied") { if (always) setState("denied"); return; }
    if (!dismissed()) setState("ask");
  }, [always]);

  if (state === "hidden") return null;

  const enable = async () => {
    setState("busy");
    const res = await Notification.requestPermission().catch(() => "denied" as NotificationPermission);
    if (res !== "granted") { setState(always ? (res === "denied" ? "denied" : "ask") : "hidden"); return; }
    const res2 = await subscribePushDetailed();
    setState("hidden");
    if (!res2.ok) {
      if (res2.reason === "brave") {
        // Brave يوقف خدمة Push افتراضياً
        toast.error(t("متصفح Brave يمنع الإشعارات افتراضياً"), {
          description: g(t("افتحي إعدادات Brave ← الخصوصية والأمان ← فعّلي «استخدام خدمات Google لرسائل Push»، ثم اضغطي «تفعيل» مرة أخرى."), t("افتح إعدادات Brave ← الخصوصية والأمان ← فعّل «استخدام خدمات Google لرسائل Push»، ثم اضغط «تفعيل» مرة أخرى.")),
          duration: 15000,
        });
        try { localStorage.removeItem(dismissKey()); } catch { /* ignore */ }
        setState("ask");
        return;
      }
      toast.error(t("تعذّر تفعيل الإشعارات على هذا الجهاز"), { description: res2.detail?.slice(0, 120) });
      return;
    }
    toast.success(g(t("تم! سيصلكِ إشعار تجربة الآن"), t("تم! سيصلك إشعار تجربة الآن")));
    testFn().then((r) => { if (!r.ok) toast.error(t("تعذّر إرسال إشعار التجربة")); }).catch(() => toast.error(t("تعذّر إرسال إشعار التجربة")));
  };
  const dismiss = () => { setState("hidden"); try { localStorage.setItem(dismissKey(), "1"); } catch { /* ignore */ } };

  return (
    <div className="mb-6 flex items-center gap-3 rounded-xl border border-gold/40 bg-gold/5 p-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/15 text-gold"><Bell className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{general ? t("إشعارات على هاتفك") : g(t("لا تفوّتي أي طلب"), t("لا تفوّت أي طلب"))}</div>
        <div className="text-xs leading-relaxed text-muted-foreground">
          {state === "install" ? (
            <>{t("على iPhone: زر المشاركة")}{" "}<Share className="inline h-3 w-3" aria-hidden />{" "}{t("ثم «إضافة إلى الشاشة الرئيسية»، وبعدها التفعيل من داخل التطبيق.")}</>
          ) : state === "denied" ? (
            t("الإشعارات مرفوضة على هذا الهاتف. يمكن السماح بها من إعدادات الهاتف ثم إشعارات هالِس أو المتصفح.")
          ) : general ? t("كل جديد يصل هاتفك فوراً") : t("إشعار على هاتفك لحظة وصول طلب أو عربون")}
        </div>
      </div>
      {(state === "ask" || state === "busy") && <button type="button" onClick={enable} disabled={state === "busy"} className="min-h-10 shrink-0 rounded-full border border-gold/60 px-4 text-sm font-medium text-foreground hover:bg-gold/15 disabled:opacity-60">{t("تفعيل")}</button>}
      {!always && <button type="button" onClick={dismiss} aria-label={t("إغلاق")} className="grid h-10 w-8 shrink-0 place-items-center text-muted-foreground"><X className="h-4 w-4" /></button>}
    </div>
  );
}
