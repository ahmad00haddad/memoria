import { createFileRoute } from "@tanstack/react-router";

// Webhook من قاعدة البيانات (trigger + pg_net) عند إدراج أي إشعار داخل الموقع:
// يرسله إلى هاتف صاحبه. النتيجة تُقرأ من net._http_response عند التشخيص.
export const Route = createFileRoute("/api/public/hooks/notification-created")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { isDbHookRequest } = await import("@/lib/hook-secret.server");
        if (!(await isDbHookRequest(request))) return new Response("Unauthorized", { status: 401 });
        const { notification_id } = (await request.json().catch(() => ({}))) as { notification_id?: unknown };
        if (typeof notification_id !== "string" || !/^[0-9a-f-]{36}$/i.test(notification_id)) {
          return new Response("bad request", { status: 400 });
        }
        const { pushNotification } = await import("@/lib/push.server");
        return Response.json(await pushNotification(notification_id));
      },
    },
  },
});
