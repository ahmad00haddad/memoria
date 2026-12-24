-- ============================================================================
-- إشعار أول عربون بالاسم الجديد: هالِس بدل ميموريا.
-- نسخة طبق الأصل عن الوظيفة بملف 20261222120000، والفرق الاسم بس.
-- بيتشغّل بعد نشر الكود: النسخة القديمة من الموقع ما عندها ترجمة إنجليزية للنص الجديد.
-- الإشعارات المخزّنة بتضل بنصّها القديم، وترجمتها باقية بـsrc/i18n/en.json.
-- ============================================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.end_free_period_on_first_deposit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.subscriptions%ROWTYPE;
  v_days int;
  v_end timestamptz;
BEGIN
  IF COALESCE(NEW.deposit_amount, 0) <= 0 OR NEW.verified_via IS NOT DISTINCT FROM 'manual' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE photographer_id = NEW.photographer_id FOR UPDATE;
  IF NOT FOUND OR v_sub.first_deposit_at IS NOT NULL THEN RETURN NEW; END IF;

  v_end := v_sub.trial_ends_at;
  IF v_sub.status = 'trial' AND v_sub.trial_ends_at > now() THEN
    SELECT 7 + 14 * count(*) INTO v_days
      FROM public.referrals WHERE referrer_id = NEW.photographer_id AND reward_granted;
    v_end := LEAST(v_sub.trial_ends_at, now() + make_interval(days => v_days));
  END IF;

  UPDATE public.subscriptions
     SET first_deposit_at = now(), trial_ends_at = v_end, updated_at = now()
   WHERE photographer_id = NEW.photographer_id;

  IF v_sub.status = 'trial' AND v_sub.trial_ends_at > now() THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    VALUES (NEW.photographer_id, 'أول عربون عبر هالِس',
            'مبروك! انتهت الفترة المجانية بتأكيد أول عربون. صفحتك تبقى تستقبل الطلبات حتى '
              || to_char(v_end AT TIME ZONE 'Asia/Amman', 'DD/MM/YYYY') || '، وبعدها يلزم الاشتراك.',
            '/dashboard/subscription');
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.end_free_period_on_first_deposit() FROM PUBLIC, anon, authenticated;

COMMIT;
