import { createFileRoute } from "@tanstack/react-router";

// Webhook من قاعدة البيانات (trigger + pg_net) عند إنشاء/تعديل أي حجز:
// يكتب الحجز فوراً في تقويم «Halesse» على Google إن كانت المصوّرة مربوطة.
export const Route = createFileRoute("/api/public/hooks/booking-changed")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { isDbHookRequest } = await import("@/lib/hook-secret.server");
        if (!(await isDbHookRequest(request))) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { booking_id, photographer_id } = (await request.json().catch(() => ({}))) as Record<string, string>;
        if (!booking_id || !photographer_id) return new Response("bad request", { status: 400 });
        const { pushOneBooking, isGoogleConfigured } = await import("@/lib/google-calendar.server");
        if (!isGoogleConfigured()) return Response.json({ skipped: "not configured" });
        try {
          return Response.json(await pushOneBooking(photographer_id, booking_id));
        } catch (e: any) {
          console.error("[google] booking-changed", e?.message);
          return Response.json({ error: e?.message }, { status: 200 });
        }
      },
    },
  },
});
