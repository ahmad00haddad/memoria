import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { t } from "@/i18n";

// ============================================================================
// zbooni.functions.ts — دفع الاشتراكات عبر زبوني (المرحلة الأولى)
// ----------------------------------------------------------------------------
// لا يوجد API بعد: المصوّرة تفتح رابط منتج الباقة على زبوني وتدفع هناك.
//   1) startZbooniSubscription: ينشئ (أو يعيد استخدام) دفعة معلّقة method=zbooni
//      برمز مرجعي MEM-XXXXXX، ويعيد رابط الدفع للباقة.
//   2) confirmZbooniSubscriptionPaid: المصوّرة تؤكّد أنها دفعت → تنبيه الأدمن،
//      والأدمن يطابق الدفعة في لوحة زبوني (بالإيميل/المرجع) ويعتمدها.
// الأسعار والروابط على الخادم فقط (server-authoritative).
// المنطق والروابط في zbooni.server.ts.
// ============================================================================

import { isPlanInput, type Period, type Tier } from "@/lib/plans";

export const startZbooniSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { tier: Tier; period: Period; expected_amount?: number }) => {
    if (!isPlanInput(d)) throw new Error("invalid plan");
    if (d.expected_amount !== undefined && !Number.isFinite(d.expected_amount)) throw new Error("invalid amount");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { userId } = context as any;
    const { openZbooniPayment } = await import("@/lib/zbooni.server");
    const payment = await openZbooniPayment(userId, data);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(userId);
    return { ...payment, email: u?.user?.email ?? null };
  });

export const confirmZbooniSubscriptionPaid = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { payment_id: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(d?.payment_id ?? "")) throw new Error("invalid payment_id");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { userId } = context as any;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: row, error } = await (supabaseAdmin as any)
      .from("subscription_payments")
      .update({ payer_confirmed_at: new Date().toISOString() })
      .eq("id", data.payment_id)
      .eq("photographer_id", userId)
      .eq("method", "zbooni")
      .eq("status", "pending")
      .select("id, amount, period_months, payment_reference, tier")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error(t("الدفعة غير موجودة أو تمت معالجتها"));

    // تنبيه الأدمن (داخلي + إيميل) — لا يمنع المصوّرة عند الفشل.
    try {
      const [{ data: prof }, { data: admins }] = await Promise.all([
        supabaseAdmin.from("profiles").select("display_name, username").eq("id", userId).maybeSingle(),
        supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin"),
      ]);
      const name = (prof as any)?.display_name || (prof as any)?.username || t("مصوّرة");
      const plan = `${row.tier === "basic" ? "Basic" : "Pro"} · ${row.period_months === 12 ? t("سنوي") : t("شهري")}`;
      const title = t("💳 دفعة زبوني بانتظار المطابقة");
      const body = t("{0} أكّدت دفع {1} د.أ ({2}) عبر زبوني — المرجع {3}.", [name, row.amount, plan, row.payment_reference]);
      if (admins?.length) {
        await supabaseAdmin.from("notifications").insert(
          admins.map((a: any) => ({ user_id: a.user_id, type: "system", title, body, link: "/admin/subscriptions" })),
        );
        const { sendEmail } = await import("@/lib/email.server");
        const base = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
        for (const a of admins as any[]) {
          const { data: u } = await supabaseAdmin.auth.admin.getUserById(a.user_id);
          const to = u?.user?.email;
          if (!to) continue;
          await sendEmail({
            to,
            subject: title,
            template: "admin_subscription_payment",
            related_user_id: userId,
            html: t("<div dir=\"rtl\" style=\"font-family:Tahoma,Arial,sans-serif;line-height:1.8\"> <h2 style=\"margin:0 0 8px\">{0}</h2> <p>{1}</p> <p>طابِق الدفعة في لوحة زبوني ثم اعتمدها: <a href=\"{2}/admin/subscriptions\">{3}/admin/subscriptions</a></p> </div>", [title, body.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!), base, base]),
          }).catch(() => {});
        }
      }
    } catch (e) {
      console.error("[zbooni] admin notify failed:", e);
    }

    return { ok: true };
  });
