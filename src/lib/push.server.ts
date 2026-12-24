// ============================================================================
// push.server.ts — إرسال Web Push (VAPID) من الـ Worker بدون مكتبات Node.
// لا ترمي أخطاء أبداً. الاشتراكات الميتة (404/410) تُحذف تلقائياً.
// الأسرار: VAPID_PRIVATE_KEY (wrangler secret) + VAPID_PUBLIC_KEY (var عامّ).
// ============================================================================

import { buildPushPayload } from "@block65/webcrypto-web-push";
import { appBase } from "@/lib/verification.server";
import { bookingIdFromLink, isPhoneUA, pushLink, waLink } from "@/lib/push-message";

export function isPushConfigured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export type PushMsg = { title: string; body: string; /** مسار داخل الموقع */ link: string;
  /** نفس الوسم يستبدل الإشعار بدل تكراره */
  tag?: string;
  /** أزرار داخل الإشعار (حتى 2): رابط داخلي يبدأ بـ / أو رابط خارجي كامل */
  actions?: { action: string; title: string; url: string }[] };

export type PushOutcome = { sent: number; failed: (number | string)[]; skipped?: string };

export async function sendPushToUser(userId: string, msg: PushMsg): Promise<PushOutcome> {
  const out: PushOutcome = { sent: 0, failed: [] };
  try {
    if (!isPushConfigured()) return { ...out, skipped: "not configured" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await (supabaseAdmin as any).from("push_subscriptions")
      .select("id, endpoint, p256dh_key, auth_key, user_agent").eq("user_id", userId);
    // الهاتف فقط: اشتراكات الكمبيوتر القديمة لا يُرسَل لها
    const subs = ((rows ?? []) as any[]).filter((s) => isPhoneUA(s.user_agent));
    if (!subs.length) return { ...out, skipped: "no phone" };

    const vapid = {
      subject: appBase(),
      publicKey: process.env.VAPID_PUBLIC_KEY!,
      privateKey: process.env.VAPID_PRIVATE_KEY!,
    };
    const data = JSON.stringify({
      title: msg.title, body: msg.body, url: `${appBase()}${msg.link}`, tag: msg.tag,
      actions: (msg.actions ?? []).slice(0, 2).map((a) => ({ ...a, url: a.url.startsWith("/") ? `${appBase()}${a.url}` : a.url })),
    });

    const dead: string[] = [];
    await Promise.all(subs.map(async (s: any) => {
      try {
        const payload = await buildPushPayload(
          { data, options: { ttl: 86400, urgency: "high" } },
          { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh_key, auth: s.auth_key } },
          vapid,
        );
        const res = await fetch(s.endpoint, payload);
        if (res.ok) { out.sent++; return; }
        out.failed.push(res.status);
        if (res.status === 404 || res.status === 410) dead.push(s.id);
        else console.error("[push] status", res.status);
      } catch (e) { out.failed.push("error"); console.error("[push] send failed", e); }
    }));
    if (dead.length) await (supabaseAdmin as any).from("push_subscriptions").delete().in("id", dead);
  } catch (e) { out.failed.push("error"); console.error("[push] failed", e); }
  return out;
}

/** يرسل صفاً من notifications إلى هاتف صاحبه (يستدعيه trigger قاعدة البيانات). */
export async function pushNotification(notificationId: string): Promise<PushOutcome> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: n } = await supabaseAdmin.from("notifications")
      .select("id, user_id, title, body, link").eq("id", notificationId).maybeSingle();
    if (!n) return { sent: 0, failed: [], skipped: "not found" };

    const link = pushLink(n.link);
    let title = n.title, body = n.body ?? "";
    const actions: NonNullable<PushMsg["actions"]> = [];
    if (link.startsWith("/dashboard")) {
      // نصوص دوال SQL مكتوبة بالمؤنّث؛ تُخاطب المصوّر بجنسه
      const { toPhotographer } = await import("@/lib/gender.server");
      title = await toPhotographer(n.user_id, title);
      body = await toPhotographer(n.user_id, body);
    }
    const bookingId = bookingIdFromLink(link);
    if (bookingId) {
      actions.push({ action: "open", title: "فتح الحجز", url: link });
      // رقم العروس لمصوّرة الحجز نفسه فقط
      const { data: bk } = await supabaseAdmin.from("bookings").select("client_phone")
        .eq("id", bookingId).eq("photographer_id", n.user_id).maybeSingle();
      const wa = waLink(bk?.client_phone);
      if (wa) actions.push({ action: "wa", title: "واتساب", url: wa });
    }
    return await sendPushToUser(n.user_id, { title, body, link, actions, tag: n.id });
  } catch (e) {
    console.error("[push] notification failed", e);
    return { sent: 0, failed: ["error"] };
  }
}
