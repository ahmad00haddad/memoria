import { createServerFn } from "@tanstack/react-start";
import { JORDAN_CITIES } from "@/lib/cities";
import { jordanToday, normalizePhone } from "@/lib/validation";
import { t } from "@/i18n";

// ============================================================================
// waitlist.functions.ts — «أخبروني عند توفّر مصوّرة»: يظهر حين لا نتائج في البحث.
// يُحفظ في contact_messages (بلا إيميل) ويصل تنبيه للأدمن، والمتابعة يدوية.
// ============================================================================

export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((d: { name: string; phone: string; city: string; date?: string }) => {
    const name = String(d?.name ?? "").trim();
    const phone = normalizePhone(String(d?.phone ?? ""));
    const city = String(d?.city ?? "").trim();
    const date = String(d?.date ?? "").trim();
    if (!name || name.length > 120) throw new Error(t("اكتبي اسمكِ"));
    if (!phone) throw new Error(t("اكتبي رقم جوال صحيحاً"));
    if (!JORDAN_CITIES.includes(city)) throw new Error(t("اختاري المدينة"));
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < jordanToday())) throw new Error(t("اختاري تاريخاً قادماً"));
    return { name, phone, city, date };
  })
  .handler(async ({ data }) => {
    const ab = await import("@/lib/abuse.server");
    if (!(await ab.allow(`ip:${ab.clientIp()}`, "waitlist_ip", 5, 3600))) throw new Error(ab.TOO_MANY);
    if (!(await ab.allow(`tel:${data.phone}`, "waitlist_phone", 3, 86400))) throw new Error(ab.TOO_MANY);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const message = `قائمة انتظار: ${data.city} — ${data.date || "بلا تاريخ محدد"}`;
    const { error } = await (supabaseAdmin as any)
      .from("contact_messages")
      .insert({ name: data.name, phone: data.phone, email: "", message });
    if (error) {
      console.error("[waitlist] insert failed:", error.message);
      throw new Error(t("تعذّر الحفظ الآن. حاولي بعد قليل."));
    }
    try {
      const { notifyAdmins } = await import("@/lib/photographer-verification.server");
      await notifyAdmins(supabaseAdmin, { title: "عروس على قائمة الانتظار", body: `${data.name} — ${data.city} — ${data.date || "بلا تاريخ"}`, link: "/admin/contact-messages" });
    } catch (e) {
      console.error("[waitlist] admin notice failed:", e);
    }
    return { ok: true };
  });
