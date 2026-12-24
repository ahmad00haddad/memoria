// سرّ الـ webhooks القادمة من قاعدة البيانات: مولَّد داخل Supabase Vault ويُقرأ بدالة لا يملك تنفيذها إلا service role.
let cachedSecret: string | null = null;

export async function isDbHookRequest(request: Request): Promise<boolean> {
  if (!cachedSecret) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.rpc("get_booking_hook_secret" as any);
    cachedSecret = (data as string | null) ?? null;
  }
  return !!cachedSecret && request.headers.get("x-hook-secret") === cachedSecret;
}
