import { createFileRoute, Outlet, redirect, ErrorComponentProps } from "@tanstack/react-router";
import { GenderProvider } from "@/hooks/use-gender";
import { AlertTriangle, RefreshCcw, Home } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { currentUidSync } from "@/lib/page-cache";
import { t, tx } from "@/i18n";

export const Route = createFileRoute("/_authenticated")({
  // Before loading the route, verify auth state on the client/server
  beforeLoad: async ({ location }) => {
    // The Supabase session lives in localStorage, so it is never visible during
    // SSR. Checking there would always "fail" and bounce a signed-in user out on
    // a hard page load (deep links / refresh). Defer the guard to the client.
    if (typeof window === "undefined") return { session: null, userId: null };

    // جلسة محفوظة على الجهاز: لا ننتظر تجديد التوكن عبر الشبكة قبل رسم الصفحة (كان يؤخّر الفتح ~1.5 ثانية).
    // Supabase يجدّده في الخلفية، وأي طلب لاحق ينتظره تلقائياً.
    const fastUid = currentUidSync();
    if (fastUid) return { session: null, userId: fastUid };

    const { data: { session }, error } = await supabase.auth.getSession();

    if (error || !session) {
      throw redirect({
        to: "/login",
        search: { redirect: location.pathname },
      });
    }

    return {
      session,
      userId: session.user.id,
    };
  },
  component: AuthenticatedLayout,
  errorComponent: GlobalAuthError,
});

function GlobalAuthError({ error, reset }: ErrorComponentProps) {
  // A stale deploy chunk failed to load: reload into the new build instead of showing an error
  if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
  const errorMessage = error instanceof Error ? error.message : String(error);
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-6">
      <div className="h-24 w-24 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
        <AlertTriangle className="h-12 w-12 text-red-500" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="font-serif text-3xl">{t("عذراً! واجهنا مشكلة 🔌")}</h1>
        <p className="text-muted-foreground">{t("حدث خطأ غير متوقع. لا تقلقي، بياناتك بأمان.")}</p>
        <p className="text-xs text-destructive bg-destructive/10 p-2 rounded-sm mt-4 text-end font-mono" dir="ltr">{tx(errorMessage)}</p>
      </div>
      <div className="flex gap-4">
        <button onClick={reset} className="inline-flex items-center gap-2 bg-charcoal text-ivory px-6 py-3 rounded-full hover:opacity-90 transition">
          <RefreshCcw className="h-4 w-4" />{" "}{t("تحديث الصفحة")}
        </button>
        <Link to="/dashboard" className="inline-flex items-center gap-2 border border-border px-6 py-3 rounded-sm hover:bg-secondary transition">
          <Home className="h-4 w-4" />{" "}{t("العودة للرئيسية")}
        </Link>
      </div>
    </div>
  );
}

function AuthenticatedLayout() {
  return <GenderProvider><Outlet /></GenderProvider>;
}
