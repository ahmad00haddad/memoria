export type OfferEmail = { title: string; subject: string; body: string; label: string; url: string };

/** قالب إيميل عروض الأسعار. النصوص تصله جاهزة ومعقّمة. */
export const offerEmailHtml = (a: OfferEmail, dir: "rtl" | "ltr") => `<div dir="${dir}" style="font-family:Tahoma,Arial,sans-serif;color:#2E2622;line-height:1.8;">
        <h2 style="margin:0 0 12px;">${a.title}</h2>${a.body}
        <p style="margin-top:24px;"><a href="${a.url}" style="background:#2E2622;color:#FAF7F2;padding:12px 22px;border-radius:24px;text-decoration:none;">${a.label}</a></p>
      </div>`;
