// منطق صرف (بلا شبكة) لإشعارات الهاتف: يُستعمل في المتصفح وعلى الخادم ويُختبر وحده.

/** الإشعارات للهاتف فقط: الكمبيوتر لا يشترك ولا يُرسَل له */
export function isPhoneUA(ua: string | null | undefined): boolean {
  return /android|iphone|ipad|ipod|mobile/i.test(ua ?? "");
}

export function isIosUA(ua: string | null | undefined): boolean {
  return /iphone|ipad|ipod/i.test(ua ?? "");
}

/** رقم الحجز من رابط لوحة المصوّرة، وإلا null */
export function bookingIdFromLink(link: string | null | undefined): string | null {
  return /^\/dashboard\/bookings\/([0-9a-f]{8}-[0-9a-f-]{27})(?:[?#]|$)/i.exec(link ?? "")?.[1] ?? null;
}

/** المسار الذي يفتحه الإشعار: داخل الموقع فقط، وإلا صفحة الإشعارات */
export function pushLink(link: string | null | undefined): string {
  return link && /^\/(?![/\\])/.test(link) ? link : "/notifications";
}

/** رابط واتساب من رقم محلي أو دولي، وإلا null */
export function waLink(phone: string | null | undefined): string | null {
  let ph = String(phone ?? "").replace(/\D/g, "");
  if (ph.startsWith("00")) ph = ph.slice(2);
  if (ph.startsWith("0")) ph = `962${ph.slice(1)}`;
  return ph.length >= 10 ? `https://wa.me/${ph}` : null;
}
