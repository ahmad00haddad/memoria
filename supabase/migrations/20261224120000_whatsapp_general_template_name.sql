-- قالب «رسالة عامة» كان يذكر اسماً قديماً للموقع (EliteCapture).
-- 1) الدالة التي تنشئ القوالب الافتراضية: نسخة 20260623140000 نفسها، تغيّر فيها الاسم، وثُبّت search_path، وعاد فحص صاحب الحساب.
--    CREATE OR REPLACE يُبقي الصلاحيات كما هي.
BEGIN;

CREATE OR REPLACE FUNCTION public.seed_default_whatsapp_templates(_photographer_id UUID)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- نسخة 20260623140000 أسقطت هذا الفحص: بدونه ينشئ أي مستخدم مسجّل قوالب في حساب غيره
  IF _photographer_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  -- welcome
  INSERT INTO whatsapp_templates (photographer_id, name, category, body, sort_order)
  SELECT _photographer_id,
         'ترحيب بطلب الحجز',
         'welcome',
         'مرحباً {{client_name}} 👋' || chr(10) ||
         'تم استلام طلب حجزك بتاريخ {{event_date}} بنجاح.' || chr(10) ||
         'متابعة حجزك: {{tracking_url}}',
         1
  WHERE NOT EXISTS (
    SELECT 1 FROM whatsapp_templates
    WHERE photographer_id = _photographer_id AND category = 'welcome'
  );

  -- confirmed
  INSERT INTO whatsapp_templates (photographer_id, name, category, body, sort_order)
  SELECT _photographer_id,
         'تأكيد الحجز',
         'confirmed',
         'تهانينا {{client_name}}! 🎉' || chr(10) ||
         'تم تأكيد حجزك بتاريخ {{event_date}}.' || chr(10) ||
         'تفاصيل الحجز: {{tracking_url}}',
         2
  WHERE NOT EXISTS (
    SELECT 1 FROM whatsapp_templates
    WHERE photographer_id = _photographer_id AND category = 'confirmed'
  );

  -- reminder
  INSERT INTO whatsapp_templates (photographer_id, name, category, body, sort_order)
  SELECT _photographer_id,
         'تذكير موعد التصوير',
         'reminder',
         'تذكير: {{client_name}} 📅' || chr(10) ||
         'موعد جلسة التصوير غداً {{event_date}}.' || chr(10) ||
         'نتمنى لكِ يوماً رائعاً! 💐',
         3
  WHERE NOT EXISTS (
    SELECT 1 FROM whatsapp_templates
    WHERE photographer_id = _photographer_id AND category = 'reminder'
  );

  -- delivery
  INSERT INTO whatsapp_templates (photographer_id, name, category, body, sort_order)
  SELECT _photographer_id,
         'جاهزية الصور',
         'delivery',
         'صورك جاهزة {{client_name}}! 🌟' || chr(10) ||
         'يمكنك مشاهدة معرضك الخاص:' || chr(10) ||
         '{{tracking_url}}',
         4
  WHERE NOT EXISTS (
    SELECT 1 FROM whatsapp_templates
    WHERE photographer_id = _photographer_id AND category = 'delivery'
  );

  -- review
  INSERT INTO whatsapp_templates (photographer_id, name, category, body, sort_order)
  SELECT _photographer_id,
         'طلب تقييم',
         'review',
         'مرحباً {{client_name}} ⭐' || chr(10) ||
         'نأمل أنكِ أحببتِ صورك! شاركي تجربتك:' || chr(10) ||
         '{{tracking_url}}',
         5
  WHERE NOT EXISTS (
    SELECT 1 FROM whatsapp_templates
    WHERE photographer_id = _photographer_id AND category = 'review'
  );

  -- general
  INSERT INTO whatsapp_templates (photographer_id, name, category, body, sort_order)
  SELECT _photographer_id,
         'رسالة عامة',
         'general',
         'مرحباً {{client_name}}، تحديث من ميموريا بخصوص حجزك مع {{photographer_name}}.',
         6
  WHERE NOT EXISTS (
    SELECT 1 FROM whatsapp_templates
    WHERE photographer_id = _photographer_id AND category = 'general'
  );
END;
$$;

-- 2) القوالب المحفوظة: فقط ما بقي مطابقاً للنص الافتراضي القديم حرفياً. أي نص عدّلته المصوّرة لا يُمسّ.
UPDATE public.whatsapp_templates
SET body = 'مرحباً {{client_name}}، تحديث من ميموريا بخصوص حجزك مع {{photographer_name}}.'
WHERE body = 'مرحباً {{client_name}}، تحديث من EliteCapture بخصوص حجزك مع {{photographer_name}}.';

COMMIT;
