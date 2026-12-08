// دوال خادم العروض للأدمن. المنطق في promotions.admin.server.ts.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ensureAdmin } from "@/lib/admin.functions";
import type { PromoInput, PromoStateAction } from "@/lib/promotions.admin.server";

export const listPromotionsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context as any;
    await ensureAdmin(supabase, userId);
    const { listPromotions } = await import("@/lib/promotions.admin.server");
    return listPromotions();
  });

export const savePromotionAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: PromoInput) => {
    if (!d || (d.id !== null && !/^[0-9a-f-]{36}$/i.test(d.id))) throw new Error("invalid input");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await ensureAdmin(supabase, userId);
    const { savePromotion } = await import("@/lib/promotions.admin.server");
    return { id: await savePromotion(userId, data) };
  });

export const setPromotionStateAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; action: PromoStateAction }) => {
    if (!/^[0-9a-f-]{36}$/i.test(d?.id ?? "") || !["pause", "resume", "archive"].includes(d.action)) {
      throw new Error("invalid input");
    }
    return d;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context as any;
    await ensureAdmin(supabase, userId);
    const { setPromotionState } = await import("@/lib/promotions.admin.server");
    await setPromotionState(userId, data.id, data.action);
    return { ok: true };
  });
