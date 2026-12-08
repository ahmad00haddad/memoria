// أسعار العروض للعرض على الصفحات. نفس مسار الحساب المستخدم عند بدء الدفع.
// لا تخزين مؤقت هنا: عرض أُوقف يجب أن يختفي فوراً.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { PromoEvent } from "@/lib/promo-events.server";

export const getPublicOffers = createServerFn({ method: "GET" }).handler(async () => {
  const { offersFor } = await import("@/lib/promotions.server");
  return offersFor(null);
});

export const getMyOffers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context as any;
    const { offersFor } = await import("@/lib/promotions.server");
    return offersFor(userId);
  });

export const trackPromoEvent = createServerFn({ method: "POST" })
  .inputValidator((d: PromoEvent) => d)
  .handler(async ({ data }) => {
    const { isPromoEvent, recordPromoEvent } = await import("@/lib/promo-events.server");
    if (!isPromoEvent(data)) return { ok: false };
    const { allow, clientIp } = await import("@/lib/abuse.server");
    if (!(await allow(clientIp(), "promo_event", 120, 3600))) return { ok: false };
    return { ok: await recordPromoEvent(data) };
  });
