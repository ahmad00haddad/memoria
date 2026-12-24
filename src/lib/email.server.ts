// Server-only Resend email sender + Arabic RTL templates.
// Never import this file directly from client/route code — load via dynamic
// import inside server-fn or server-route handlers.

type SendArgs = {
  to: string;
  subject: string;
  html: string;
  template: string;
  related_booking_id?: string | null;
  related_user_id?: string | null;
  /** إيميل للعروس عن مصوّر/ة بعينه (بدون حجز، مثل عروض الأسعار): يُكتب النص بجنسه. */
  about_photographer_id?: string | null;
};

// إيميل العروس يتحدث عن المصوّر بجنسه؛ إيميل المصوّر يخاطبه بجنسه
async function genderizeEmail(args: SendArgs): Promise<SendArgs> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const g = await import("@/lib/gender.server");
    let pid = args.about_photographer_id ?? null;
    if (!pid && args.related_booking_id) {
      const { data: b } = await supabaseAdmin.from("bookings").select("photographer_id, client_email").eq("id", args.related_booking_id).maybeSingle();
      if (b && String((b as any).client_email ?? "").toLowerCase() === args.to.toLowerCase()) pid = (b as any).photographer_id;
    }
    if (pid) {
      return { ...args, subject: await g.aboutPhotographer(pid, args.subject), html: await g.aboutPhotographer(pid, args.html) };
    }
    if (args.related_user_id) {
      // المستلم صاحب الحساب نفسه (المصوّر/ة) ← يُخاطَب بجنسه
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(args.related_user_id);
      if (u?.user?.email && u.user.email.toLowerCase() === args.to.toLowerCase()) {
        return { ...args, subject: await g.toPhotographer(args.related_user_id, args.subject), html: await g.toPhotographer(args.related_user_id, args.html) };
      }
    }
  } catch (e) { console.error("[email] genderize failed", e); }
  return args;
}

// ✅ إصلاح: يقرأ من env بدلاً من hardcoded — يجب ضبط EMAIL_FROM في Cloudflare/Supabase
const FROM = process.env.EMAIL_FROM;

export async function sendEmail(argsIn: SendArgs): Promise<{ ok: boolean; id?: string; error?: string; skipped?: boolean }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const args = await genderizeEmail(argsIn);
  const apiKey = process.env.RESEND_API_KEY;

  // No API key or no FROM address → log as skipped, never throw (booking flow must keep working).
  if (!apiKey || !FROM) {
    await supabaseAdmin.from("email_log").insert({
      template: args.template, recipient: args.to, subject: args.subject,
      related_booking_id: args.related_booking_id ?? null,
      related_user_id: args.related_user_id ?? null,
      status: "skipped", error: "RESEND_API_KEY not configured",
    });
    return { ok: false, skipped: true };
  }

  // Basic email validation
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(args.to)) {
    await supabaseAdmin.from("email_log").insert({
      template: args.template, recipient: args.to, subject: args.subject,
      related_booking_id: args.related_booking_id ?? null,
      status: "failed", error: "invalid recipient email",
    });
    return { ok: false, error: "invalid recipient" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: FROM,
        to: [args.to],
        subject: args.subject,
        html: framed(args.html),
      }),
    });
    const body: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      await supabaseAdmin.from("email_log").insert({
        template: args.template, recipient: args.to, subject: args.subject,
        related_booking_id: args.related_booking_id ?? null,
        related_user_id: args.related_user_id ?? null,
        status: "failed", error: body?.message || `HTTP ${res.status}`,
      });
      return { ok: false, error: body?.message || `HTTP ${res.status}` };
    }
    await supabaseAdmin.from("email_log").insert({
      template: args.template, recipient: args.to, subject: args.subject,
      related_booking_id: args.related_booking_id ?? null,
      related_user_id: args.related_user_id ?? null,
      status: "sent", provider_id: body?.id ?? null,
    });
    return { ok: true, id: body?.id };
  } catch (e: any) {
    await supabaseAdmin.from("email_log").insert({
      template: args.template, recipient: args.to, subject: args.subject,
      related_booking_id: args.related_booking_id ?? null,
      related_user_id: args.related_user_id ?? null,
      status: "failed", error: String(e?.message || e),
    });
    return { ok: false, error: String(e?.message || e) };
  }
}

// ---------- Shared layout ----------
const markCells = () => `<td><img src="${appBase()}/app-icon-192.png" width="40" height="40" alt="" style="display:block;border-radius:10px;"></td>
              <td width="12"></td>`;

/** رأس كل الرسائل. الأيقونة إلها خلفيتها الغامقة فبتضل واضحة بأي وضع، والاسم نص فبيظهر حتى لو الصور محجوبة. */
export function emailHeader() {
  return `<tr><td style="padding:22px 28px;border-bottom:1px solid #F3EAE2;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              ${markCells()}
              <td><div style="font-size:20px;color:#2E2622;">هالِس</div><div style="font-size:12px;color:#735643;margin-top:2px;">منصة مصوّرات الأعراس والمناسبات</div></td>
            </tr></table>
          </td></tr>`;
}

/** الرسائل القصيرة (رمز التأكيد، استرجاع الروابط، عروض السعر) بتنبعت كمقطع بس: منحطها بنفس الإطار، وباتجاه المقطع نفسه.
 * الرأس هون الاسم بس، لأن المقطع ممكن يكون إنجليزي. */
export function framed(html: string) {
  if (/^\s*<!doctype/i.test(html)) return html;
  const dir = /^\s*<div dir="ltr"/.test(html) ? "ltr" : "rtl";
  return `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"></head>
  <body style="margin:0;background:#FAF7F2;font-family:Tahoma,Arial,sans-serif;color:#2E2622;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #E6DACF;border-radius:12px;overflow:hidden;">
          <tr><td style="padding:22px 28px;border-bottom:1px solid #F3EAE2;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              ${markCells()}
              <td style="font-size:20px;color:#2E2622;">${dir === "ltr" ? "Halesse" : "هالِس"}</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:28px;">${html}</td></tr>
        </table>
      </td></tr>
    </table>
  </body></html>`;
}

function layout(title: string, inner: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
  <body style="margin:0;background:#FAF7F2;font-family:Tahoma,Arial,sans-serif;color:#2E2622;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #E6DACF;border-radius:12px;overflow:hidden;">
          ${emailHeader()}
          <tr><td style="padding:28px;">
            <h1 style="font-size:22px;margin:0 0 16px;color:#2E2622;">${escapeHtml(title)}</h1>
            <div style="font-size:15px;line-height:1.8;color:#2E2622;">${inner}</div>
            ${cta ? `<div style="margin-top:28px;text-align:center;">
              <a href="${escapeAttr(cta.url)}" style="display:inline-block;background:#2E2622;color:#FAF7F2;text-decoration:none;padding:12px 28px;border-radius:24px;font-size:14px;font-weight:600;">${escapeHtml(cta.label)}</a>
            </div>` : ""}
          </td></tr>
          <tr><td style="padding:16px 28px;background:#FAF7F2;border-top:1px solid #F3EAE2;font-size:11px;color:#735643;text-align:center;">
            هذه رسالة آلية من هالِس — لا داعي للرد عليها مباشرة.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body></html>`;
}

function escapeHtml(s: string) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
function escapeAttr(s: string) { return escapeHtml(s).replace(/`/g, "&#96;"); }

function appBase(): string {
  // Used to build absolute URLs in emails. Falls back to published domain.
  return process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";
}

// ---------- Templates ----------

/** Plain message: each line becomes an escaped paragraph, plus one button. */
export function tplMessage(args: { subject: string; title: string; lines: string[]; cta?: { label: string; url: string } }) {
  return {
    subject: args.subject,
    html: layout(args.title, args.lines.map((l) => `<p>${escapeHtml(l)}</p>`).join(""), args.cta),
  };
}
export function tplNewBookingForPhotographer(args: {
  photographer_name: string; client_name: string; service_label: string;
  event_date: string; start_time: string; total: number; booking_id: string;
}) {
  return {
    subject: `طلب حجز جديد من ${args.client_name}`,
    html: layout("طلب حجز جديد 🎉", `
      <p>مرحباً ${escapeHtml(args.photographer_name)},</p>
      <p>وصل طلب حجز جديد إلى حسابك:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
        <tr><td style="padding:8px 0;color:#735643;width:120px;">العميلة:</td><td style="padding:8px 0;font-weight:600;">${escapeHtml(args.client_name)}</td></tr>
        <tr><td style="padding:8px 0;color:#735643;">الباقة:</td><td style="padding:8px 0;">${escapeHtml(args.service_label)}</td></tr>
        <tr><td style="padding:8px 0;color:#735643;">التاريخ:</td><td style="padding:8px 0;">${escapeHtml(args.event_date)} – ${escapeHtml(args.start_time)}</td></tr>
        <tr><td style="padding:8px 0;color:#735643;">الإجمالي:</td><td style="padding:8px 0;font-weight:600;color:#8A6A54;">${args.total.toFixed(2)} د.أ</td></tr>
      </table>
      <p>لديكِ <strong>24 ساعة</strong> لقبول الطلب أو رفضه. التاريخ محجوز لهذه العروس حتى تردّي، وبعد المهلة يُلغى الطلب تلقائياً.</p>`,
      { label: "فتح الحجز", url: `${appBase()}/dashboard/bookings/${args.booking_id}` }),
  };
}

export function tplBookingReceivedForClient(args: {
  client_name: string; photographer_name: string; event_date: string;
  total: number; deposit: number; track_token: string; approval_hours?: number;
}) {
  return {
    subject: `تم استلام طلب حجزك مع ${args.photographer_name}`,
    html: layout("تم استلام طلب حجزك 💌", `
      <p>مرحباً ${escapeHtml(args.client_name)},</p>
      <p>استلمنا طلب حجزك مع <strong>${escapeHtml(args.photographer_name)}</strong> بتاريخ <strong>${escapeHtml(args.event_date)}</strong>.</p>
      <p>المبلغ الإجمالي: <strong>${args.total.toFixed(2)} د.أ</strong><br>
      العربون المطلوب لتثبيت الحجز: <strong style="color:#8A6A54;">${args.deposit.toFixed(2)} د.أ</strong></p>
      <p>التاريخ محجوز لكِ الآن. المصوّرة ستراجع طلبك خلال <strong>${args.approval_hours ?? 24} ساعة</strong>، وبعد موافقتها تظهر لكِ تفاصيل دفع العربون في صفحة المتابعة. لا تحوّلي أي مبلغ قبل موافقتها.</p>`,
      { label: "متابعة الحجز", url: `${appBase()}/track/${args.track_token}` }),
  };
}

export function tplDepositConfirmed(args: {
  client_name: string; photographer_name: string; event_date: string; track_token: string;
}) {
  return {
    subject: "تم تأكيد حجزك ✅",
    html: layout("تم تأكيد الحجز", `
      <p>مرحباً ${escapeHtml(args.client_name)},</p>
      <p>تم استلام العربون وتأكيد حجزك مع <strong>${escapeHtml(args.photographer_name)}</strong> بتاريخ <strong>${escapeHtml(args.event_date)}</strong>.</p>
      <p>سنرسل لك تذكيراً قبل موعد التصوير بـ 24 ساعة.</p>`,
      { label: "صفحة الحجز", url: `${appBase()}/track/${args.track_token}` }),
  };
}

export function tplEventReminder24h(args: {
  client_name: string; photographer_name: string; event_date: string;
  start_time: string; end_time?: string | null; venue?: string | null; track_token: string;
  photographer_phone?: string | null; remaining?: number | null;
}) {
  return {
    subject: "تذكير: موعد تصويرك غداً 📸",
    html: layout("تذكير بموعد التصوير", `
      <p>مرحباً ${escapeHtml(args.client_name)},</p>
      <p>هذا تذكير بأن موعد تصويرك مع <strong>${escapeHtml(args.photographer_name)}</strong> غداً بتاريخ <strong>${escapeHtml(args.event_date)}</strong> الساعة <strong>${escapeHtml(args.start_time)}</strong>.</p>
      ${args.end_time ? `<p>حتى الساعة: ${escapeHtml(args.end_time)}</p>` : ""}
      ${args.venue ? `<p>الموقع: ${escapeHtml(args.venue)}</p>` : ""}
      ${args.photographer_phone ? `<p>رقم المصوّرة ليوم العرس: <strong dir="ltr">${escapeHtml(args.photographer_phone)}</strong></p>` : ""}
      ${args.remaining ? `<p>المتبقي بعد الحفل: ${escapeHtml(String(args.remaining))} د.أ</p>` : ""}
      <p>احتفظي بهذه الرسالة: فيها كل ما تحتاجينه حتى لو تعذّر فتح الموقع يوم العرس.</p>
      <p>نتمنى لك يوماً لا يُنسى ✨</p>`,
      { label: "تفاصيل الحجز", url: `${appBase()}/track/${args.track_token}` }),
  };
}

export function tplBalanceDue(args: {
  client_name: string; photographer_name: string; remaining: number; track_token: string;
}) {
  return {
    subject: "تذكير: باقي مبلغ التصوير",
    html: layout("باقي مبلغ التصوير", `
      <p>مرحباً ${escapeHtml(args.client_name)},</p>
      <p>ألف مبروك 🤍 نتمنى أن يكون يومك جميلاً.</p>
      <p>باقي مبلغ التصوير مع <strong>${escapeHtml(args.photographer_name)}</strong>: <strong>${args.remaining.toFixed(2)} د.أ</strong>. حوّليه لها بنفس طريقة العربون حتى تحفظي حقّها وحقّك وتستلمي صورك.</p>`,
      { label: "صفحة الحجز", url: `${appBase()}/track/${args.track_token}` }),
  };
}

export function tplSetupReminder(args: { name: string; hasPhoto: boolean; hasPackage: boolean; day: number }) {
  // خطوة واحدة واضحة: أول ما ينقص من الإعداد
  const next = !args.hasPhoto
    ? "أضيفي صورتك واسمك. هذا أول ما تراه العروس."
    : !args.hasPackage
      ? "أضيفي أول باقة بسعرها. بدونها لا تستطيع العروس إرسال طلب."
      : "صفحتك شبه جاهزة. راجعيها وانشريها لتظهر في البحث.";
  return {
    subject: args.day === 1 ? "صفحتك على هالِس تنتظرك" : "خطوة واحدة وتظهر صفحتك للعرائس",
    html: layout("أكملي إعداد صفحتك", `
      <p>مرحباً${args.name ? " " + escapeHtml(args.name) : ""},</p>
      <p>سجّلتِ في هالِس ولم تُنشر صفحتك بعد، لذلك لا تراها العرائس في البحث.</p>
      <p><strong>الخطوة التالية:</strong> ${next}</p>
      <p>الإعداد كله يأخذ حوالي 5 دقائق، ويُحفظ أول بأول.</p>`,
      { label: "أكملي الإعداد", url: `${appBase()}/onboarding` }),
  };
}

export function tplGalleryDelivered(args: {
  client_name: string; photographer_name: string; track_token: string;
}) {
  return {
    subject: `صورك جاهزة من ${args.photographer_name} 🎞️`,
    html: layout("صورك جاهزة!", `
      <p>مرحباً ${escapeHtml(args.client_name)},</p>
      <p>سلّمت <strong>${escapeHtml(args.photographer_name)}</strong> معرض صورك. يمكنك مشاهدة الصور وتحميلها من الرابط أدناه.</p>`,
      { label: "فتح المعرض", url: `${appBase()}/track/${args.track_token}` }),
  };
}

export function tplSubscriptionExpiring(args: {
  photographer_name: string; days_left: number;
}) {
  return {
    subject: `اشتراكك ينتهي خلال ${args.days_left} أيام`,
    html: layout("تذكير بانتهاء الاشتراك", `
      <p>مرحباً ${escapeHtml(args.photographer_name)},</p>
      <p>ينتهي اشتراكك في هالِس خلال <strong>${args.days_left}</strong> أيام.</p>
      <p>جدّدي الاشتراك من لوحة التحكم لتجنّب توقّف ظهور ملفك في نتائج البحث.</p>`,
      { label: "تجديد الاشتراك", url: `${appBase()}/dashboard/subscription` }),
  };
}

export function tplBookingCancelled(args: {
  client_name: string; photographer_name: string; event_date: string;
  refund_amount: number; by: "photographer" | "client";
  track_token?: string; booking_id?: string; reason?: string | null;
  deposit_confirmed?: boolean;
}) {
  // عند الإلغاء من المصوّرة: رسالة للعميل (مع معلومات الاسترداد إن وُجدت).
  // عند الإلغاء من العميل: رسالة للمصوّرة (إشعار).
  if (args.by === "photographer") {
    const refundBlock = args.refund_amount <= 0
      ? ""
      : args.deposit_confirmed === false
        ? `<p>المصوّرة لم تؤكّد وصول العربون لحسابها. إن كان التحويل (<strong style="color:#8A6A54;">${args.refund_amount.toFixed(2)} د.أ</strong>) قد وصلها فعليها إرجاعه كاملاً لكِ؛ احتفظي بإيصال التحويل.</p>`
        : `<p>بما أن الإلغاء من المصوّرة، عليها إرجاع العربون كاملاً لكِ مباشرة: <strong style="color:#8A6A54;">${args.refund_amount.toFixed(2)} د.أ</strong>.</p>`;
    return {
      subject: "تم إلغاء حجزك",
      html: layout("تم إلغاء الحجز", `
        <p>مرحباً ${escapeHtml(args.client_name)},</p>
        <p>نأسف لإبلاغك بأنّه تم إلغاء حجزك مع <strong>${escapeHtml(args.photographer_name)}</strong> بتاريخ <strong>${escapeHtml(args.event_date)}</strong>.</p>
        ${args.reason ? `<p>سبب الإلغاء: ${escapeHtml(args.reason)}</p>` : ""}
        ${refundBlock}
        <p>للاستفسار يمكنك متابعة صفحة الحجز أو التواصل مع المصوّرة.</p>`,
        args.track_token ? { label: "صفحة الحجز", url: `${appBase()}/track/${args.track_token}` } : undefined),
    };
  }
  return {
    subject: `ألغى ${args.client_name} طلب الحجز`,
    html: layout("ألغى العميل الحجز", `
      <p>مرحباً ${escapeHtml(args.photographer_name)},</p>
      <p>قام <strong>${escapeHtml(args.client_name)}</strong> بإلغاء الحجز بتاريخ <strong>${escapeHtml(args.event_date)}</strong>. أصبح الموعد متاحاً مجدداً.</p>
      ${args.refund_amount > 0 ? `<p>حسب سياسة العربون التي اخترتِها، عليكِ إرجاع <strong>${args.refund_amount.toFixed(2)} د.أ</strong> للعروس مباشرة.</p>` : ""}`,
      args.booking_id ? { label: "فتح الحجز", url: `${appBase()}/dashboard/bookings/${args.booking_id}` } : undefined),
  };
}

/**
 * إيميل للعميل: تم استرداد العربون بنجاح.
 */
export function tplDepositRefunded(clientName: string, amount: number, eventDate: string) {
  return layout("تم استرداد العربون ✓", `
    <p>مرحباً ${escapeHtml(clientName)},</p>
    <p>نودّ إبلاغك بأنّه تم استرداد العربون بقيمة <strong style="color:#8A6A54;">${amount.toFixed(2)} د.أ</strong> بنجاح.</p>
    <p>كان العربون مرتبطاً بحجزك بتاريخ <strong>${escapeHtml(eventDate)}</strong>.</p>
    <p>يُرجى مراجعة حسابك البنكي خلال 3-5 أيام عمل لتأكيد وصول المبلغ.</p>
    <p>شكراً لاستخدامك هالِس.</p>`);
}