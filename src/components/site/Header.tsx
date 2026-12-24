import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Menu, Settings, ChevronRight } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";
import { LangToggle } from "@/components/site/LangToggle";
import { getLang, dirOf } from "@/i18n";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { useAuthState } from "@/hooks/use-auth-state";
import { t, tx } from "@/i18n";

export function Header() {
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [openMenu, setOpenMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [visitorRole, setVisitorRole] = useState<"client" | "photographer" | "guest" | null>(null);
  const [jiggle, setJiggle] = useState(false);
  const prevNotifs = useRef(0);
  const { loading: authLoading, authed, userId, isPhotographer } = useAuthState();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (unreadNotifs > prevNotifs.current) {
      setJiggle(true);
      setTimeout(() => setJiggle(false), 1000);
    }
    prevNotifs.current = unreadNotifs;
  }, [unreadNotifs]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // قراءة دور الزائر من localStorage
  useEffect(() => {
    try {
      const r = localStorage.getItem("memoria_visitor_role") as "client" | "photographer" | "guest" | null;
      setVisitorRole(r);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const loadUnread = async () => {
      if (!userId) { setUnreadNotifs(0); setUnreadMsgs(0); return; }
      
      const { count: notifCount } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false);
        
      const { count: msgCount } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .neq("sender_id", userId)
        .is("read_at", null); // Assuming null read_at means unread and sender is not us.
        
      if (active) {
        setUnreadNotifs(notifCount ?? 0);
        setUnreadMsgs(msgCount ?? 0);
      }
    };

    void loadUnread();

    // ✅ Real-time: الاشتراك في الإشعارات الجديدة فوراً بدون polling
    if (userId) {
      channel = supabase
        .channel(`notif-badge-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          () => {
            if (active) setUnreadNotifs((prev) => prev + 1);
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          () => {
            // عند قراءة الإشعارات، أعد حساب العدد
            if (active) void loadUnread();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
          },
          (payload) => {
             // Only count if sender is not us (we need to fetch if it's meant for us, but simple check is sender_id != userId)
             if (active && payload.new.sender_id !== userId) setUnreadMsgs((prev) => prev + 1);
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "messages",
          },
          () => {
            if (active) void loadUnread();
          }
        )
        .subscribe();
    }

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [userId]);

  // الهاتف داخل اللوحة: شريط علوي صغير (رجوع + إشعارات) بدل هيدر الموقع العام؛ الشريط السفلي يكفي للتنقل
  const appMode = isPhotographer && (/^\/dashboard\/.+/.test(pathname) || pathname === "/notifications");

  return (
    <>
    {appMode && (
      <div className="vt-top-bar sm:hidden sticky top-0 z-40 flex h-12 items-center justify-between border-b border-border/50 bg-background/95 px-3 backdrop-blur">
        {/^\/dashboard\/bookings\/.+/.test(pathname) ? (
          <Link to="/dashboard/bookings" className="inline-flex min-h-10 items-center gap-1 text-sm text-foreground">
            <ChevronRight className="h-5 w-5" />{t("الحجوزات")}
          </Link>
        ) : (
          <Link to="/dashboard" className="inline-flex min-h-10 items-center gap-1 text-sm text-foreground">
            <ChevronRight className="h-5 w-5" />{t("لوحتي")}
          </Link>
        )}
        <Link to="/notifications" aria-label={t("الإشعارات")} className="relative grid h-10 w-10 place-items-center text-muted-foreground">
          <Bell className="h-5 w-5" />
          {unreadNotifs > 0 && <span key={unreadNotifs} className="elastic-dot absolute end-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] text-destructive-foreground">{unreadNotifs > 9 ? "9+" : unreadNotifs}</span>}
        </Link>
      </div>
    )}
    <header
      className={`${appMode ? "hidden sm:block " : ""}sticky top-0 z-40 border-b transition-all duration-300 ${
        scrolled
          ? "bg-background/95 backdrop-blur-sm border-border/50 py-1"
          : "bg-background/60 backdrop-blur-md border-transparent py-2"
      }`}
    >
      {/* الشعار بلا تصغير، والأزرار تنزل تحته فقط إذا لم يتّسع السطر */}
      <div className="container-editorial flex items-center justify-between max-sm:flex-wrap">
        <div className="flex max-sm:min-w-min max-sm:grow max-sm:basis-0 max-sm:[&_img]:max-w-none">
        <Link to="/" className="elastic-press-soft flex items-center gap-2 group">
          <img src="/favicon.svg" alt="" width={36} height={36} className="h-9 w-9 transition-transform duration-700 ease-out group-hover:rotate-[25deg] group-hover:scale-105" />
          <div className="leading-tight">
            <div className="font-serif text-lg tracking-wide">Memoria <span className="text-muted-foreground text-sm">{t("ميموريا")}</span></div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("ذاكرة يومكِ · الأردن")}</div>
          </div>
        </Link>
        </div>
        <nav className="ms-auto flex items-center gap-1 max-sm:flex-wrap max-sm:justify-end sm:gap-2 text-sm">
          {/* ── روابط تكيّفية حسب دور الزائر ── */}
          {authed && isPhotographer ? (
            // ── مصوّرة مسجّلة: أدوات عملها بدل روابط العرائس ──
            <>
              <NavLink to="/dashboard/bookings" className="hidden sm:inline-flex">{t("الحجوزات")}</NavLink>
              <NavLink to="/dashboard/calendar" className="hidden md:inline-flex">{t("التقويم")}</NavLink>
              <Link to="/dashboard/settings" aria-label={t("الإعدادات")} title={t("الإعدادات")} className="grid h-9 w-9 place-items-center rounded-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
                <Settings className="h-[18px] w-[18px]" />
              </Link>
            </>
          ) : authed ? (
            // ── مسجّل دخول: عرض الروابط الكاملة ──
            <>
              <NavLink to="/search" className="hidden sm:inline-flex">{t("ابحث عن مصوّر")}</NavLink>
              <NavLink to="/guide" className="hidden md:inline-flex">{t("كيف يعمل")}</NavLink>
            </>
          ) : visitorRole === "client" ? (
            // ── زائر | دور العروس: روابط البحث فقط ──
            <>
              <NavLink to="/search" className="hidden sm:inline-flex">{t("ابحثي عن مصوّرة")}</NavLink>
              <NavLink to="/guide" className="hidden md:inline-flex">{t("كيف يعمل")}</NavLink>
              <button
                onClick={() => { 
                  try { localStorage.setItem("memoria_visitor_role", "photographer"); } catch { /* ignore */ } 
                  setVisitorRole("photographer");
                  navigate({ to: "/photographers/join" });
                }}
                className="hidden md:inline-flex text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-sm hover:bg-secondary transition-colors"
                title={t("تغيير الدور")}
              >
                {t("📷 أنا مصوّر/ة")}
              </button>
            </>
          ) : visitorRole === "photographer" ? (
            // ── زائر | دور المصوّرة: روابط المصوّرات فقط ──
            <>
              <NavLink to="/for-photographers" className="hidden sm:inline-flex">{t("للمصوّرات")}</NavLink>
              <NavLink to="/photographers/join" className="hidden md:inline-flex">{t("انضمي مجاناً")}</NavLink>
              <NavLink to="/pricing" className="hidden md:inline-flex">{t("الأسعار")}</NavLink>
              <button
                onClick={() => { 
                  try { localStorage.setItem("memoria_visitor_role", "client"); } catch { /* ignore */ } 
                  setVisitorRole("client");
                  navigate({ to: "/search" });
                }}
                className="hidden md:inline-flex text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-sm hover:bg-secondary transition-colors"
                title={t("تغيير الدور")}
              >
                {t("🌸 أنا عروس")}
              </button>
            </>
          ) : (
            // ── زائر جديد بدون دور محفوظ: روابط محايدة ──
            <>
              <NavLink to="/search" className="hidden sm:inline-flex">{t("ابحث عن مصوّر")}</NavLink>
              <NavLink to="/for-photographers" className="hidden lg:inline-flex">{t("للمصوّرات")}</NavLink>
            </>
          )}
          {authed && (
            <div className="flex items-center gap-2">
              <Link to="/dashboard" className="relative px-2 py-2 rounded-sm hover:bg-secondary transition-colors" aria-label={t("الرسائل")}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-message-square"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                {unreadMsgs > 0 && (
                  <span key={unreadMsgs} className="elastic-dot absolute -top-1 -end-1 bg-charcoal text-ivory dark:bg-gold dark:text-charcoal text-[11px] min-w-[18px] h-[18px] grid place-items-center rounded-full px-1">{tx(unreadMsgs)}</span>
                )}
              </Link>
              <Link to="/notifications" className="relative px-2 py-2 rounded-sm hover:bg-secondary transition-colors group" aria-label={t("إشعارات")}>
                <motion.div animate={jiggle ? { rotate: [0, -20, 20, -15, 15, -10, 10, 0] } : { rotate: 0 }} transition={{ duration: 0.6 }}>
                  <Bell className="h-5 w-5" />
                </motion.div>
                {unreadNotifs > 0 && (
                  // a new notification pops the badge in and sends out one ring
                  <motion.span
                    key={unreadNotifs}
                    className="absolute -top-1 -end-1 bg-red-600 text-white text-[11px] min-w-[18px] h-[18px] grid place-items-center rounded-full px-1"
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 520, damping: 14 }}
                  >
                    <span aria-hidden className="absolute inset-0 rounded-full bg-red-600 opacity-0 animate-ping [animation-duration:1.2s] [animation-iteration-count:1]" />
                    <span className="relative">{tx(unreadNotifs)}</span>
                  </motion.span>
                )}
              </Link>
            </div>
          )}
          <LangToggle />
          <ThemeToggle />
          {authLoading ? (
            <span className="hidden sm:inline-flex h-9 w-24 rounded-sm bg-secondary/70" aria-hidden="true" />
          ) : authed ? (
            <Link to="/dashboard" className="hidden sm:inline-flex px-4 py-2 rounded-sm bg-charcoal text-ivory text-sm hover:opacity-90 transition-opacity">{t("لوحتي")}</Link>
          ) : (
            <Link to="/login" className="hidden sm:inline-flex px-4 py-2 rounded-sm bg-charcoal text-ivory text-sm hover:opacity-90 transition-opacity">{t("تسجيل الدخول")}</Link>
          )}
          <Sheet open={openMenu} onOpenChange={setOpenMenu}>
            <SheetTrigger asChild>
              <button className="hidden sm:grid md:hidden h-9 w-9 place-items-center rounded-sm border border-border/60 hover:bg-secondary" aria-label={t("القائمة")}>
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side={getLang() === "ar" ? "right" : "left"} className="w-72" dir={dirOf(getLang())}>
              <SheetHeader>
                <SheetTitle>{t("القائمة")}</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1 text-sm">
                {/* روابط حسب الدور */}
                {authed || visitorRole === "client" || !visitorRole ? (
                  <SheetClose asChild><Link to="/search" className="px-3 py-2.5 rounded-sm hover:bg-secondary">{t("ابحثي عن مصوّرة")}</Link></SheetClose>
                ) : null}
                {authed || !visitorRole ? (
                  <SheetClose asChild><Link to="/guide" className="px-3 py-2.5 rounded-sm hover:bg-secondary">{t("كيف يعمل")}</Link></SheetClose>
                ) : null}
                {(authed || visitorRole === "photographer" || !visitorRole) && (
                  <>
                    <SheetClose asChild><Link to="/for-photographers" className="px-3 py-2.5 rounded-sm hover:bg-secondary">{t("للمصوّرات")}</Link></SheetClose>
                    <SheetClose asChild><Link to="/pricing" className="px-3 py-2.5 rounded-sm hover:bg-secondary">{t("الأسعار")}</Link></SheetClose>
                  </>
                )}
                {!authLoading && !authed && visitorRole === "photographer" && (
                  <SheetClose asChild><Link to="/photographers/join" className="px-3 py-2.5 rounded-sm hover:bg-secondary">{t("انضمي مجاناً")}</Link></SheetClose>
                )}
                {/* تغيير الدور */}
                {!authed && (visitorRole === "client" || visitorRole === "photographer") && (
                  <button
                    onClick={() => {
                      const newRole = visitorRole === "client" ? "photographer" : "client";
                      try { localStorage.setItem("memoria_visitor_role", newRole); } catch { /* ignore */ }
                      setVisitorRole(newRole);
                      setOpenMenu(false);
                      if (newRole === "photographer") {
                        navigate({ to: "/photographers/join" });
                      } else {
                        navigate({ to: "/search" });
                      }
                    }}
                    className="px-3 py-2.5 rounded-sm text-muted-foreground hover:bg-secondary text-start"
                  >
                    {visitorRole === "client" ? t("📷 أنا مصوّر/ة — غيّري الدور") : t("🌸 أنا عروس — غيّري الدور")}
                  </button>
                )}
                <div className="my-2 h-px bg-border" />
                {authLoading ? (
                  <div className="h-10 rounded-sm bg-secondary/70" aria-hidden="true" />
                ) : authed ? (
                  <SheetClose asChild>
                    <Link to="/dashboard" className="px-3 py-2.5 rounded-sm bg-charcoal text-ivory text-center hover:opacity-90">{t("لوحتي")}</Link>
                  </SheetClose>
                ) : (
                  <SheetClose asChild>
                    <Link to="/login" className="px-3 py-2.5 rounded-sm bg-charcoal text-ivory text-center hover:opacity-90">{t("تسجيل الدخول")}</Link>
                  </SheetClose>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </nav>
      </div>
    </header>
    </>
  );
}

function NavLink({
  to,
  children,
  className = "",
}: {
  to: string;
  children: React.ReactNode;
  className?: string;
}) {
  const active = useRouterState({ select: (s) => s.location.pathname === to });
  return (
    <Link to={to as any} className={`relative group px-2 py-1 rounded-sm hover:bg-secondary transition-colors ${className}`}>
      <span className="relative z-10">{children}</span>
      {/* the current page's link underlines itself, drawing in from the reading start */}
      {active && (
        <motion.span
          aria-hidden
          className="absolute bottom-0 end-0 start-0 h-px bg-gold origin-right"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ type: "spring", stiffness: 160, damping: 11, delay: 0.3 }}
        />
      )}
      <motion.span
        className="absolute bottom-0 end-0 start-0 h-px bg-gold origin-left"
        initial={{ scaleX: 0 }}
        whileHover={{ scaleX: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      />
    </Link>
  );
}
