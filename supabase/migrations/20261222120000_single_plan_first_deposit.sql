-- ============================================================================
-- باقة واحدة، مجانية حتى أول عربون مؤكّد أو 90 يوماً (قرار المالك 2026-12-22)
-- ----------------------------------------------------------------------------
-- * كل اشتراك فعّال = كل الميزات. 'basic' تبقى فقط لمن انتهى اشتراكها (الحدود).
-- * التجربة 90 يوماً. عند تأكيد أول عربون لحجز جاء عبر المنصّة تبقى 7 أيام للدفع
--   (+14 يوماً عن كل مكافأة إحالة)، ولا تطول التجربة أبداً عن نهايتها الأصلية.
-- * الحجوزات اليدوية (verified_via = 'manual') لا تُنهي المجانية.
-- ============================================================================
BEGIN;

ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS first_deposit_at timestamptz;
ALTER TABLE public.subscriptions ALTER COLUMN trial_ends_at SET DEFAULT (now() + interval '90 days');

CREATE OR REPLACE FUNCTION public.photographer_tier(_pid uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT CASE
      WHEN s.status = 'trial' AND s.trial_ends_at > now() THEN 'pro'
      WHEN s.status = 'active' AND (s.current_period_end IS NULL OR s.current_period_end > now()) THEN 'pro'
      ELSE 'basic'
    END
    FROM public.subscriptions s
    WHERE s.photographer_id = _pid
  ), 'basic');
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF (NEW.raw_user_meta_data->>'role') = 'photographer'
     OR COALESCE(NEW.raw_app_meta_data->>'provider', 'email') <> 'email' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'photographer') ON CONFLICT DO NOTHING;
    INSERT INTO public.profiles (id, username, display_name)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
      COALESCE(NEW.raw_user_meta_data->>'display_name',
               NEW.raw_user_meta_data->>'full_name',
               NEW.raw_user_meta_data->>'name',
               NEW.email)
    ) ON CONFLICT DO NOTHING;
    INSERT INTO public.subscriptions (photographer_id, status, trial_ends_at)
    VALUES (NEW.id, 'trial', now() + interval '90 days')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;

-- من هي في التجربة الآن (أو انتهت تجربتها ولم تدفع) تحصل على نفس المدة من تاريخ تسجيلها
UPDATE public.subscriptions
   SET trial_ends_at = GREATEST(trial_ends_at, created_at + interval '90 days'), updated_at = now()
 WHERE status = 'trial';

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
    VALUES (NEW.photographer_id, 'أول عربون عبر ميموريا',
            'مبروك! انتهت الفترة المجانية بتأكيد أول عربون. صفحتك تبقى تستقبل الطلبات حتى '
              || to_char(v_end AT TIME ZONE 'Asia/Amman', 'DD/MM/YYYY') || '، وبعدها يلزم الاشتراك.',
            '/dashboard/subscription');
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.end_free_period_on_first_deposit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS bookings_first_deposit ON public.bookings;
CREATE TRIGGER bookings_first_deposit
  AFTER UPDATE OF deposit_confirmed_at ON public.bookings
  FOR EACH ROW
  WHEN (OLD.deposit_confirmed_at IS NULL AND NEW.deposit_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.end_free_period_on_first_deposit();

-- الحدود تبقى لمن انتهى اشتراكها فقط: الرسالة تقول ذلك
CREATE OR REPLACE FUNCTION public.enforce_basic_package_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.package::text <> 'addon'
     AND public.photographer_tier(NEW.photographer_id) = 'basic'
     AND (SELECT count(*) FROM public.pricing_rules r
          WHERE r.photographer_id = NEW.photographer_id AND r.package::text <> 'addon') >= 3 THEN
    RAISE EXCEPTION 'اشتراكك منتهٍ، والحد 3 باقات. فعّلي الاشتراك لباقات بلا حد'
      USING ERRCODE = 'P0001', HINT = 'BASIC_PACKAGE_LIMIT';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_portfolio_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n int := COALESCE(cardinality(NEW.portfolio_urls), 0);
  cap int;
BEGIN
  IF n <= 20 OR n <= COALESCE(cardinality(OLD.portfolio_urls), 0) THEN
    RETURN NEW;
  END IF;
  cap := CASE WHEN public.photographer_tier(NEW.id) = 'pro' THEN 60 ELSE 20 END;
  IF n > cap THEN
    IF cap = 20 THEN
      RAISE EXCEPTION 'اشتراكك منتهٍ، والحد 20 صورة. فعّلي الاشتراك لحتى 60 صورة'
        USING ERRCODE = 'P0001', HINT = 'BASIC_PHOTO_LIMIT';
    END IF;
    RAISE EXCEPTION 'الحد الأقصى لمعرض الأعمال هو 60 صورة';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_basic_visible_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.package::text <> 'addon' AND NEW.is_visible AND NOT COALESCE(OLD.is_visible, false)
     AND public.photographer_tier(NEW.photographer_id) = 'basic'
     AND (SELECT count(*) FROM public.pricing_rules r
          WHERE r.photographer_id = NEW.photographer_id AND r.id <> NEW.id
            AND r.package::text <> 'addon' AND r.is_visible) >= 3 THEN
    RAISE EXCEPTION 'اشتراكك منتهٍ، وتظهر 3 باقات فقط. أخفي باقة أخرى أولاً أو فعّلي الاشتراك'
      USING ERRCODE = 'P0001', HINT = 'BASIC_VISIBLE_LIMIT';
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
