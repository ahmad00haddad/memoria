import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { t } from "@/i18n";

// ============================================================================
// paytabs.functions.ts — بدء دفع الاشتراك عبر PayTabs (يدوي، كل فترة)
// ----------------------------------------------------------------------------
// السعر والمدة من الخادم فقط. ننشئ صف subscription_payments (method=gateway,
// status=pending) ونستخدم id الصف كـ cart_id لدى PayTabs، ثم نعيد رابط الصفحة.
// إن لم تُضبط مفاتيح PayTabs نعيد configured=false ويبقى مسار زبوني اليدوي.
// ============================================================================

import { isPlanInput, type Period, type Tier } from "@/lib/plans";

// البطاقة مطفأة (قرار المالك 2026-12-08): الدفع عبر زبوني حتى يتأكد أين تصل أموال PayTabs.
// لإعادتها: PAYTABS_CHECKOUT_ENABLED=1. التسوية والـ callback تبقى تعمل للدفعات السابقة.
const cardCheckoutEnabled = () => process.env.PAYTABS_CHECKOUT_ENABLED === "1";

export const getPayTabsStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { isPayTabsConfigured } = await import("@/lib/paytabs.server");
  return { enabled: cardCheckoutEnabled() && isPayTabsConfigured() };
});

export const startPayTabsSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { tier: Tier; period: Period }) => {
    if (!isPlanInput(d)) throw new Error("invalid plan");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { userId } = context as any;
    const { isPayTabsConfigured, createHostedPayment } = await import("@/lib/paytabs.server");
    if (!cardCheckoutEnabled() || !isPayTabsConfigured()) return { configured: false as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { resolvePlan } = await import("@/lib/plans.server");
    const plan = await resolvePlan(userId, data.tier, data.period);

    const [{ data: prof }, { data: u }] = await Promise.all([
      supabaseAdmin.from("profiles").select("display_name, username").eq("id", userId).maybeSingle(),
      supabaseAdmin.auth.admin.getUserById(userId),
    ]);
    const email = u?.user?.email;
    if (!email) throw new Error(t("لا يوجد بريد إلكتروني على الحساب"));

    const { data: row, error } = await (supabaseAdmin as any)
      .from("subscription_payments")
      .insert({
        photographer_id: userId,
        amount: plan.jod,
        currency: "JOD",
        period_months: plan.months,
        tier: plan.tier,
        method: "gateway",
        status: "pending",
        notes: `PayTabs · ${plan.name}`,
      })
      .select("id")
      .single();
    if (error || !row) throw new Error(error?.message || t("تعذّر إنشاء الدفعة"));

    const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
    try {
      const { redirectUrl, tranRef } = await createHostedPayment({
        cartId: row.id,
        amount: plan.jod,
        currency: "JOD",
        description: `Memoria ${plan.name} — ${plan.months === 12 ? t("اشتراك سنوي") : t("اشتراك شهري")}`,
        callbackUrl: `${base}/api/public/hooks/paytabs`,
        returnUrl: `${base}/api/public/hooks/paytabs`,
        customer: { name: (prof as any)?.display_name || (prof as any)?.username || "Memoria", email },
      });
      // نحفظ tran_ref لنتمكن من مطابقة الدفعة لاحقاً حتى لو فُقد الإشعار.
      if (tranRef) {
        await (supabaseAdmin as any).from("subscription_payments").update({ payment_reference: tranRef }).eq("id", row.id);
      }
      return { configured: true as const, url: redirectUrl };
    } catch (e: any) {
      await (supabaseAdmin as any)
        .from("subscription_payments")
        .update({ status: "rejected", notes: `PayTabs: ${e?.message || "request failed"}` })
        .eq("id", row.id);
      throw new Error(t("تعذّر فتح صفحة الدفع، حاولي مجدداً"));
    }
  });
