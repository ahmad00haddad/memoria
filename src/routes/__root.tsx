import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { installFriendlyToasts } from "@/lib/friendlyErrors";
installFriendlyToasts();
import { supabase } from "@/integrations/supabase/client";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ThemeProvider } from "@/components/theme-provider";
import "lenis/dist/lenis.css";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
const PhotographerCommandPalette = lazy(() => import("@/components/CommandPalette").then((m) => ({ default: m.PhotographerCommandPalette })));
import { LazyMotion, domAnimation, motion, AnimatePresence, MotionConfig } from "framer-motion";
import { MobileTabBar } from "@/components/site/MobileTabBar";
const PwaInstallPrompt = lazy(() => import("@/components/site/PwaInstallPrompt").then((m) => ({ default: m.PwaInstallPrompt })));
const BrideGame = lazy(() => import("@/components/site/BrideGame").then((m) => ({ default: m.BrideGame })));
import { ClientTour } from "@/components/ClientTour";
const PhotographerTour = lazy(() => import("@/components/PhotographerTour").then((m) => ({ default: m.PhotographerTour })));
import { IntroContext, markIntroSeen, readIntro } from "@/lib/intro";
import { FirstVisitIntro } from "@/components/site/FirstVisitIntro";
import { followLight, lightNow } from "@/lib/living-light";
import { getLang, dirOf, LANG_COOKIE } from "@/i18n";
import { t as tr } from "@/i18n";

/** The mark drawn small and still: these two pages must work even when nothing else loads. */
function DoorMark() {
  return (
    <svg viewBox="0 0 120 96" aria-hidden className="mx-auto h-24 text-foreground">
      <path d="M58 52C59 74 84 92 120 95H58Z" fill="#C9AC92" fillOpacity="0.45" />
      <path d="M18 95V46a20 20 0 0 1 40 0v49Z" fill="#C9AC92" />
      <path d="M10 2v93M10 46a28 28 0 0 1 56 0v10" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 pt-10 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-10" dir={dirOf(getLang())}>
      <div className="max-w-md text-center">
        <DoorMark />
        <h1 className="mt-6 font-serif text-5xl text-foreground tabular-nums">404</h1>
        <h2 className="mt-4 font-serif text-2xl text-foreground">{tr("الصفحة غير موجودة")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {tr("الصفحة التي تبحثين عنها غير موجودة أو تم نقلها.")}
        </p>
        <div className="mt-6">
          <p className="mb-3 text-xs text-muted-foreground">{tr("العبي بينما نلاقي الصفحة")}</p>
          <Suspense fallback={null}><BrideGame /></Suspense>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm text-primary-foreground transition hover:opacity-90"
          >
            {tr("العودة للرئيسية")}
          </Link>
          <Link
            to="/search"
            className="inline-flex items-center justify-center rounded-full border border-border bg-background px-6 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
          >
            {tr("ابحثي عن مصوّرة")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  // A stale deploy chunk failed to load: reload into the new build instead of showing an error
  if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 pt-10 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-10" dir={dirOf(getLang())}>
      <div className="max-w-md text-center">
        <DoorMark />
        <h1 className="mt-6 font-serif text-2xl text-foreground">
          {tr("تعذّر تحميل هذه الصفحة")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {tr("حدث خلل غير متوقع. يمكنكِ المحاولة مجدداً أو العودة للرئيسية.")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm text-primary-foreground transition hover:opacity-90"
          >
            {tr("إعادة المحاولة")}
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full border border-border bg-background px-6 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
          >
            {tr("الرئيسية")}
          </Link>
        </div>
      </div>
    </div>
  );
}


// إذا فشل تحميل ملف من /assets/ (نشر جديد بدّل الملفات، أو المتصفح احتفظ بنسخة 404/503)
// الصفحة بتعلق على "جارٍ التحميل": نجيب الملفات من جديد متجاوزين الـ cache ونعيد التحميل مرة وحدة بس.
const ASSET_RELOAD_GUARD = `(function(){
  var K = '__asset_reload';
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (!t || !(t.tagName === 'SCRIPT' || t.tagName === 'LINK')) return;
    var u = t.src || t.href || '';
    if (u.indexOf('/assets/') < 0) return;
    try { if (sessionStorage.getItem(K)) return; sessionStorage.setItem(K, '1'); } catch (_) { return; }
    var us = [u];
    document.querySelectorAll('script[src*="/assets/"],link[href*="/assets/"]').forEach(function (n) { us.push(n.src || n.href); });
    Promise.all(us.map(function (x) { return fetch(x, { cache: 'reload' }).catch(function () {}); }))
      .then(function () { location.reload(); });
  }, true);
  window.addEventListener('load', function () {
    setTimeout(function () { try { sessionStorage.removeItem(K); } catch (_) {} }, 10000);
  });
})();`;

// Public page change: the new page rises 8px on a calm spring (back: drops in from above).
// No exit animation: the old wrapper's <Outlet> would already show the new page, so it
// appeared, faded out and faded in again.
const PAGE_EASE = [0.22, 1, 0.36, 1] as const;
const PAGE_VARIANTS = {
  enter: (d: number) => ({ opacity: 0, y: 8 * d }),
  shown: { opacity: 1, y: 0, transition: { opacity: { duration: 0.24, ease: PAGE_EASE }, y: { type: "spring" as const, stiffness: 260, damping: 24 } } },
};

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Halesse" },
      { title: tr("هالِس: احجزي مصوّرة عرسكِ في الأردن") },
      { name: "description", content: tr("هالِس: منصة أردنية متخصّصة في حجز مصوّرات الأعراس. مواعيد واضحة، عقود رقمية، وعربون موثّق — بعيداً عن فوضى الواتساب.") },
      { property: "og:title", content: tr("هالِس: احجزي مصوّرة عرسكِ في الأردن") },
      { property: "og:description", content: tr("هالِس: منصة أردنية متخصّصة في حجز مصوّرات الأعراس. مواعيد واضحة، عقود رقمية، وعربون موثّق — بعيداً عن فوضى الواتساب.") },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-halesse.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@memoria_jo" },
      { name: "twitter:title", content: tr("هالِس: احجزي مصوّرة عرسكِ في الأردن") },
      { name: "twitter:description", content: tr("هالِس: منصة أردنية متخصّصة في حجز مصوّرات الأعراس.") },
      { name: "twitter:image", content: "https://memoria-production.ahmad000haddad.workers.dev/og-halesse.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32.png" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg", media: "(prefers-color-scheme: light)" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon-dark.svg", media: "(prefers-color-scheme: dark)" },
    ],
    scripts: [
      // GA: يُحمَّل فقط عند وجود VITE_GA_MEASUREMENT_ID صالح (يبدأ بـ G-) لتفادي نداءات placeholder
      ...(import.meta.env.VITE_GA_MEASUREMENT_ID && ((import.meta.env.VITE_GA_MEASUREMENT_ID as string).startsWith('G-') && import.meta.env.VITE_GA_MEASUREMENT_ID !== 'G-XXXXXXXXXX')
        ? [
            {
              src: `https://www.googletagmanager.com/gtag/js?id=${import.meta.env.VITE_GA_MEASUREMENT_ID}`,
              async: true,
            },
            {
              children: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${import.meta.env.VITE_GA_MEASUREMENT_ID}');
              `,
            },
          ]
        : []),
      {
        // رابط Lovable القديم يعمل على قاعدة بيانات قديمة — نحوّل زوّاره للموقع الحقيقي
        // مع الإبقاء على نفس الصفحة (مثل /track/... أو /photographers/...).
        children: "(function(){if(location.hostname==='memoria-jo.lovable.app'){location.replace('https://memoria-production.ahmad000haddad.workers.dev'+location.pathname+location.search+location.hash);}})();",
      },
      {
        // The homepage builds itself on load; don't let the browser restore a mid-page scroll
        children: "if(location.pathname==='/'&&'scrollRestoration' in history)history.scrollRestoration='manual';",
      },
      {
        children: "(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e) { /* ignore */ }})();",
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Halesse",
          alternateName: ["هالِس", "هالِس".replace(/\p{M}/gu, "")], // وبدون كسرة كمان: هيك الناس بتكتبها بجوجل
          url: "https://memoria-production.ahmad000haddad.workers.dev",
          inLanguage: "ar",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://memoria-production.ahmad000haddad.workers.dev/search?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang={getLang()} dir={dirOf(getLang())} data-light={lightNow()} suppressHydrationWarning>
      <head>
        {/* أول شي بالصفحة: إذا فشل تحميل ملف من /assets/ (نشر جديد بدّل الملفات، أو المتصفح احتفظ بنسخة 404/503)
            الصفحة بتعلق على "جارٍ التحميل". نجيب الملفات من جديد متجاوزين الـ cache ونعيد التحميل مرة وحدة بس. */}
        <script dangerouslySetInnerHTML={{ __html: ASSET_RELOAD_GUARD }} />
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

let formTouched = false;

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => followLight(), []);
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") {
        return;
      }

      // Must be a macrotask: router.invalidate() re-runs beforeLoad → getSession(),
      // which deadlocks if it runs while this callback still holds the auth lock
      // (the "page hangs until refresh" bug when returning to the dashboard).
      setTimeout(() => {
        router.invalidate();

        if (event !== "SIGNED_OUT") {
          queryClient.invalidateQueries();
        } else {
          queryClient.clear();
        }
      }, 0);
    });

    return () => subscription.unsubscribe();
  }, [queryClient, router]);

  // بعد كل نشر جديد تُحذف ملفات JS القديمة من الخادم؛ التبويب المفتوح مسبقاً
  // يفشل في تحميلها فيعلق على الشاشة الرمادية. نعيد التحميل مرة واحدة تلقائياً.
  // Route chunks load through plain dynamic import(), which never fires
  // vite:preloadError — so also catch the rejected import itself. The guard is
  // a timestamp (not a once-per-session flag) so a second deploy later in the
  // same session still recovers, while a truly broken chunk can't loop.
  useEffect(() => {
    const KEY = "memoria.chunk-reload-at";
    const reloadOnce = () => {
      try {
        const last = Number(sessionStorage.getItem(KEY) || 0);
        if (Date.now() - last < 30_000) return;
        sessionStorage.setItem(KEY, String(Date.now()));
      } catch { /* ignore */ }
      window.location.reload();
    };
    const isChunkError = (msg: string) =>
      /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch dynamically|is not a valid JavaScript MIME type|ChunkLoadError/i.test(msg);
    const onPreloadError = (e: Event) => { e.preventDefault(); reloadOnce(); };
    const onRejection = (e: PromiseRejectionEvent) => {
      const msg = String((e.reason as any)?.message ?? e.reason ?? "");
      if (isChunkError(msg)) reloadOnce();
    };
    const onError = (e: ErrorEvent) => { if (isChunkError(String(e.message ?? ""))) reloadOnce(); };
    window.addEventListener("vite:preloadError", onPreloadError);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("error", onError);
    (window as any).__memoriaChunkReload = (err: unknown) => {
      if (isChunkError(String((err as any)?.message ?? err ?? ""))) { reloadOnce(); return true; }
      return false;
    };
    return () => {
      window.removeEventListener("vite:preloadError", onPreloadError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("error", onError);
    };
  }, []);

  // هل كتبت الزائرة شيئاً أو فتحت اختيار ملف في هذه الصفحة؟ يمنع التحديث الصامت من مسحه.
  useEffect(() => {
    const touch = () => { formTouched = true; };
    const pickFile = (e: Event) => { if ((e.target as HTMLElement | null)?.matches?.('input[type="file"]')) touch(); };
    document.addEventListener("input", touch, true);
    document.addEventListener("change", touch, true);
    document.addEventListener("click", pickFile, true);
    return () => {
      document.removeEventListener("input", touch, true);
      document.removeEventListener("change", touch, true);
      document.removeEventListener("click", pickFile, true);
    };
  }, []);

  // PWA (PR4): تسجيل الـ service worker + التقاط حدث التثبيت لاستخدامه في صفحة /app.
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      const onLoad = () => {
        navigator.serviceWorker.register("/sw.js").then((reg) => {
          // فحص النسخة الجديدة عند العودة للتطبيق
          document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
        }).catch(() => {});
      };
      // نسخة جديدة استلمت التحكم: نحدّث بصمت عندما يكون التطبيق في الخلفية (لا «حدّث الصفحة»)
      // ولا نحدّث وفي الصفحة نموذج لمسته: قد تكون بدّلت لتطبيق البنك أو تختار صورة الإيصال
      let hadController = !!navigator.serviceWorker.controller;
      let updateWaiting = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController) { hadController = true; return; }
        if (updateWaiting) return;
        updateWaiting = true;
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden" && !formTouched) window.location.reload();
        });
      });
      window.addEventListener("load", onLoad);
      // إن كانت الصفحة محمّلة مسبقاً
      if (document.readyState === "complete") onLoad();
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      (window as any).__deferredInstallPrompt = e;
      window.dispatchEvent(new Event("pwa-installable"));
    };
    const onInstalled = () => {
      (window as any).__deferredInstallPrompt = null;
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // M7: Smooth scroll with Lenis — مُعطّل في مسارات Dashboard/Admin (جداول + Kanban لا تحتاج smooth scroll)
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => { formTouched = false; }, [pathname]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    // تعطيل Lenis في لوحة التحكم والمسارات الإدارية
    if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin') || pathname.startsWith('/notifications')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    
    let cancelled = false;
    let animationFrameId = 0;
    let lenis: { raf: (t: number) => void; destroy: () => void } | null = null;
    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({
        duration: 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        smoothWheel: true,
      });
      const raf = (time: number) => {
        lenis?.raf(time);
        animationFrameId = requestAnimationFrame(raf);
      };
      animationFrameId = requestAnimationFrame(raf);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrameId);
      lenis?.destroy();
    };
  }, [pathname]);

  // Page entrance animation (Task 7)
  // Keyed on the page actually rendered, not the URL: the URL changes before the content does.
  const pageKey = useRouterState({ select: (s) => s.matches[s.matches.length - 1]?.pathname });
  const firstPage = useRef(true);
  const appRoute = pathname.startsWith("/dashboard") || pathname === "/notifications";
  useEffect(() => { firstPage.current = false; }, []);
  // Direction of travel: going back in history (lower history index) moves the other way
  const nav = useRef({ path: pathname, idx: 0, dir: 1 });
  useEffect(() => { nav.current.idx = window.history.state?.__TSR_index ?? 0; }, []);
  if (typeof window !== "undefined" && nav.current.path !== pathname) {
    const idx = window.history.state?.__TSR_index ?? nav.current.idx + 1;
    nav.current = { path: pathname, idx, dir: idx < nav.current.idx ? -1 : 1 };
  }
  const navDir = nav.current.dir;

  // Entrance choreography plays on a browser's first visit only (see lib/intro).
  // Read once per page load: the server and the hydrating client agree, and the
  // whole first session keeps the intro until the next full load.
  const [intro] = useState(readIntro);
  useEffect(() => { markIntroSeen(); }, []);
  // ?lang=en in a shared link sticks for the rest of the visit
  // (only then: no cookie = no choice yet, so a photographer's default language can apply)
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("lang")) return;
    document.cookie = `${LANG_COOKIE}=${getLang()}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  }, []);
  // The soft page entrances play on every visit to public pages. Inside the app
  // (dashboard/admin), used many times a day, they play on the first visit only.
  const appArea = /^\/(dashboard|admin|notifications)/.test(pathname);
  // على الهاتف: حركات الدخول في أول زيارة فقط — تكرارها مع كل تنقّل يجعل الصفحات تبدو بطيئة.
  // يُقرأ بعد التركيب (لا أثناء الرسم) كي يطابق الخادمَ في أول تحميل؛ يسري على التنقّلات التالية.
  const [isPhone, setIsPhone] = useState(false);
  useEffect(() => { setIsPhone(window.matchMedia("(max-width: 639px)").matches); }, []);
  const playEntrances = intro || (!appArea && !isPhone);
  // The big one-time opening runs on public pages only (not the app, not
  // tracking/contract links people open from WhatsApp). When it fades,
  // bumping the epoch remounts the page so its own entrance builds in view.
  const introEligible = !/^\/(dashboard|admin|notifications|track|contracts|review|login|forgot-password|reset-password|recover|onboarding|app|api)/.test(pathname);
  const [showIntro] = useState(() => intro && introEligible && !(typeof window !== "undefined" && window.parent !== window));
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => setEmbedded(window.parent !== window), []);
  const [epoch, setEpoch] = useState(0);
  const onIntroReveal = useCallback(() => setEpoch(1), []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ConfirmProvider>
          <LazyMotion features={domAnimation}>
           <MotionConfig reducedMotion="user">
            <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:start-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-background focus:text-foreground focus:border focus:rounded-sm focus:shadow-sm">
              {tr("تخطي إلى المحتوى الرئيسي")}
            </a>
            {showIntro && <FirstVisitIntro onReveal={onIntroReveal} />}
            {/* No initial={false} here: it is inherited by every page and would make all
                their entrance animations render already finished. The wrapper itself
                skips its fade only on the very first page. */}
            <motion.div
              id="main-content"
              key={pageKey}
              custom={navDir}
              variants={PAGE_VARIANTS}
              // صفحات اللوحة: الانتقال بـ View Transitions فقط
              initial={firstPage.current || appRoute ? false : "enter"}
              animate="shown"
            >
              {/* Remounts with each page: on return visits initial={false} renders every
                  entrance already finished; things that mount later (galleries,
                  booking steps, filtered results) still animate. */}
              <IntroContext.Provider key={epoch} value={playEntrances}>
                <AnimatePresence initial={playEntrances}>
                  <Outlet key="page" />
                </AnimatePresence>
              </IntroContext.Provider>
            </motion.div>
            <MobileTabBar />
            <Suspense fallback={null}><PhotographerCommandPalette /></Suspense>
            {/* داخل معاينة الإعدادات: الصفحة فقط، بلا جولات أو نوافذ ترويجية */}
            {!embedded && <>
            <Suspense fallback={null}><PwaInstallPrompt /></Suspense>
            <ClientTour />
            <Suspense fallback={null}><PhotographerTour /></Suspense>
            </>}
            <Toaster position="top-center" richColors closeButton />
           </MotionConfig>
          </LazyMotion>
        </ConfirmProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
