export type OfferEmail = { title: string; subject: string; body: string; label: string; url: string };

/** قالب إيميل عروض الأسعار. النصوص تصله جاهزة ومعقّمة. */
export const offerEmailHtml = (a: OfferEmail, dir: "rtl" | "ltr") => `<div dir="${dir}" style="font-family:Tahoma,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1a1a1a;line-height:1.8;">
        <h2 style="font-family:Georgia,serif;">${a.title}</h2>${a.body}
        <p style="margin-top:24px;"><a href="${a.url}" style="background:#1a1a1a;color:#fff;padding:12px 22px;border-radius:4px;text-decoration:none;">${a.label}</a></p>
      </div>`;
