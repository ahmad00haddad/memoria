// تتبّع العروض من المتصفح: معرّف عشوائي لهذا المتصفح، بلا أي بيانات شخصية.
// لا ننتظر ولا نُظهر خطأ: التتبّع لا يعطّل الصفحة أبداً.
import { useEffect } from "react";
import { trackPromoEvent } from "@/lib/offers.functions";
import type { OfferView } from "@/lib/promotions";

const KEY = "memoria_promo_sid";
const sent = new Set<string>();
let memory = "";

function sessionKey(): string {
  try {
    memory = localStorage.getItem(KEY) || memory || crypto.randomUUID();
    localStorage.setItem(KEY, memory);
  } catch {
    memory ||= crypto.randomUUID();
  }
  return memory;
}

export function trackPromo(type: "view" | "click", offer: OfferView) {
  const once = `${type}:${offer.promotionId}`;
  if (sent.has(once)) return;
  sent.add(once);
  try {
    const { promotionId, tier, period } = offer;
    trackPromoEvent({ data: { promotionId, type, sessionKey: sessionKey(), tier, period } }).catch(() => {});
  } catch {
    // متصفح بلا crypto: لا تتبّع
  }
}

/** يُوضع بجانب بطاقة عرض ظاهرة للمصوّرة (لا في معاينة الأدمن). */
export function PromoViewed({ offer }: { offer: OfferView }) {
  useEffect(() => { trackPromo("view", offer); }, [offer.promotionId]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
