import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { PageLoader } from "@/components/ui/loading";
import { useEffect, useState } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import {
  Users, CreditCard, LayoutDashboard, Star, DollarSign,
  Calendar, AlertTriangle, Bell, FileText, Award, ShieldAlert,
  Mail, RefreshCw, Percent,
} from "lucide-react";
import { t, tx } from "@/i18n";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate({ to: "/login" }); return; }
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      setIsAdmin((roles ?? []).some((r: any) => r.role === "admin"));
      setLoading(false);
    })();
  }, [navigate]);

  if (loading) return <PageLoader />;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container-editorial py-24 text-center">
          <h1 className="font-serif text-3xl mb-2">{t("غير مصرّح")}</h1>
          <p className="text-muted-foreground">{t("هذه الصفحة للمشرفين فقط.")}</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container-editorial py-10">
        <div className="text-xs uppercase tracking-[0.3em] text-gold mb-1">{t("لوحة الإدارة")}</div>
        <h1 className="font-serif text-4xl mb-6">{t("إدارة المنصة")}</h1>

        {/* ─── Primary Nav ─── */}
        <nav className="flex flex-wrap gap-2 mb-2 border-b border-border pb-3">
          <TabLink to="/admin" exact icon={<LayoutDashboard className="h-4 w-4" />} label={t("نظرة عامة")} />
          <TabLink to="/admin/photographers" icon={<Users className="h-4 w-4" />} label={t("المصوّرات")} />
          <TabLink to="/admin/funnel" icon={<Users className="h-4 w-4" />} label={t("وين بيتعثّروا")} />
          <TabLink to="/admin/bookings" icon={<Calendar className="h-4 w-4" />} label={t("الحجوزات")} />
          <TabLink to="/admin/subscriptions" icon={<CreditCard className="h-4 w-4" />} label={t("الدفعات")} />
          <TabLink to="/admin/promotions" icon={<Percent className="h-4 w-4" />} label={t("العروض الترويجية")} />
          <TabLink to="/admin/reviews" icon={<Star className="h-4 w-4" />} label={t("التقييمات")} />
          <TabLink to="/admin/disputes" icon={<AlertTriangle className="h-4 w-4" />} label={t("النزاعات")} />
          <TabLink to="/admin/reports" icon={<ShieldAlert className="h-4 w-4" />} label={t("البلاغات")} />
          <TabLink to="/admin/refunds" icon={<DollarSign className="h-4 w-4" />} label={t("الاستردادات")} />
          <TabLink to="/admin/contracts" icon={<FileText className="h-4 w-4" />} label={t("العقود")} />
          <TabLink to="/admin/referrals" icon={<Award className="h-4 w-4" />} label={t("الإحالات")} />
          <TabLink to="/admin/roles" icon={<ShieldAlert className="h-4 w-4" />} label={t("الأدوار")} />
          <TabLink to="/admin/notifications" icon={<Bell className="h-4 w-4" />} label={t("الإشعارات")} />
          <TabLink to="/admin/email-log" icon={<Mail className="h-4 w-4" />} label={t("سجل البريد")} />
          <TabLink to="/admin/audit-log" icon={<RefreshCw className="h-4 w-4" />} label={t("سجل العمليات")} />
          <TabLink to="/admin/contact-messages" icon={<Mail className="h-4 w-4" />} label={t("رسائل التواصل")} />
        </nav>

        <Outlet />
      </div>
      <Footer />
    </div>
  );
}

function TabLink({ to, label, icon, exact }: { to: string; label: string; icon: React.ReactNode; exact?: boolean }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact }}
      className="inline-flex items-center gap-2 px-3 py-2 rounded-sm text-sm border border-transparent hover:bg-secondary whitespace-nowrap"
      activeProps={{ className: "inline-flex items-center gap-2 px-3 py-2 rounded-sm text-sm border border-gold/30 bg-gold/5 text-gold whitespace-nowrap" }}
    >
      {tx(icon)} {tx(label)}
    </Link>
  );
}