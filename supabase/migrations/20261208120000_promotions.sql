-- ============================================================================
-- Promotional offers (phase 2). Additive only.
-- Design: docs/superpowers/specs/2026-12-08-promotions-system-design.md
-- * Base prices stay in src/lib/plans.ts; the server checks price < base.
-- * promotion_targets.price is the binding price (= the Zbooni product price).
-- * No client access at all: RLS on, no policies, service_role only.
-- * All writes go through save_promotion / set_promotion_state, serialized by an
--   advisory lock so two admins cannot create overlapping offers.
-- ============================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  internal_name text NOT NULL CHECK (length(btrim(internal_name)) BETWEEN 1 AND 120),
  title_ar text NOT NULL CHECK (length(btrim(title_ar)) BETWEEN 1 AND 120),
  title_en text CHECK (length(title_en) <= 120),
  description_ar text NOT NULL DEFAULT '' CHECK (length(description_ar) <= 400),
  description_en text CHECK (length(description_en) <= 400),
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed', 'price')),
  audience text NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'new', 'existing')),
  max_uses_per_user int CHECK (max_uses_per_user >= 1), -- NULL = unlimited
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  paused_at timestamptz,
  archived_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT promotions_range CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.promotion_targets (
  promotion_id uuid NOT NULL REFERENCES public.promotions(id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('basic', 'pro')),
  period text NOT NULL CHECK (period IN ('monthly', 'yearly')),
  value numeric(10,3) NOT NULL CHECK (value > 0),
  price numeric(10,3) NOT NULL CHECK (price > 0),
  zbooni_url text NOT NULL CHECK (zbooni_url ~ '^https://[a-z0-9-]+\.zbooni\.com/[^[:space:]]+$'),
  PRIMARY KEY (promotion_id, tier, period)
);

CREATE TABLE IF NOT EXISTS public.promotion_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  promotion_id uuid NOT NULL REFERENCES public.promotions(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('view', 'click')),
  session_key text NOT NULL CHECK (length(session_key) BETWEEN 8 AND 64),
  user_id uuid,
  tier text CHECK (tier IN ('basic', 'pro')),
  period text CHECK (period IN ('monthly', 'yearly')),
  day date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Amman')::date),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (promotion_id, type, session_key, day)
);

ALTER TABLE public.subscription_payments
  ADD COLUMN IF NOT EXISTS promotion_id uuid REFERENCES public.promotions(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS base_amount numeric(10,3),
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10,3),
  ADD COLUMN IF NOT EXISTS promo_snapshot jsonb,
  ADD COLUMN IF NOT EXISTS price_valid_until timestamptz;

CREATE INDEX IF NOT EXISTS subscription_payments_promotion_idx
  ON public.subscription_payments (promotion_id) WHERE promotion_id IS NOT NULL;

ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.promotions, public.promotion_targets, public.promotion_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.promotions, public.promotion_targets, public.promotion_events TO service_role;

-- Same rule as promoOverlaps() in src/lib/promotions.ts.
CREATE OR REPLACE FUNCTION public.promotion_has_overlap(_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.promotions a
    JOIN public.promotion_targets ta ON ta.promotion_id = a.id
    JOIN public.promotion_targets tb ON tb.tier = ta.tier AND tb.period = ta.period AND tb.promotion_id <> a.id
    JOIN public.promotions b ON b.id = tb.promotion_id
    WHERE a.id = _id
      AND a.paused_at IS NULL AND a.archived_at IS NULL
      AND b.paused_at IS NULL AND b.archived_at IS NULL
      AND a.starts_at < b.ends_at AND b.starts_at < a.ends_at
  );
$$;

-- Create (_id NULL) or update an offer with its targets in one transaction.
CREATE OR REPLACE FUNCTION public.save_promotion(_id uuid, _data jsonb, _targets jsonb, _actor uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid := _id;
  v_old public.promotions%ROWTYPE;
  v_type text := _data->>'discount_type';
  v_used boolean := false;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('promotions'));

  IF jsonb_typeof(_targets) IS DISTINCT FROM 'array' OR jsonb_array_length(_targets) = 0 THEN
    RAISE EXCEPTION 'PROMO_NO_TARGETS';
  END IF;
  IF v_type = 'percent' AND EXISTS (
    SELECT 1 FROM jsonb_to_recordset(_targets) AS t(value numeric) WHERE t.value IS NULL OR t.value < 1 OR t.value > 99
  ) THEN
    RAISE EXCEPTION 'PROMO_BAD_PERCENT';
  END IF;

  IF v_id IS NOT NULL THEN
    SELECT * INTO v_old FROM public.promotions WHERE id = v_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'PROMO_NOT_FOUND'; END IF;
    IF v_old.archived_at IS NOT NULL THEN RAISE EXCEPTION 'PROMO_ARCHIVED'; END IF;

    -- Once a payment row references the offer: type, targets and prices are frozen.
    v_used := EXISTS (SELECT 1 FROM public.subscription_payments WHERE promotion_id = v_id);
    IF v_used AND (
      v_type IS DISTINCT FROM v_old.discount_type
      OR EXISTS (
        (SELECT tier, period, value, price FROM public.promotion_targets WHERE promotion_id = v_id
         EXCEPT SELECT tier, period, value::numeric(10,3), price::numeric(10,3)
                FROM jsonb_to_recordset(_targets) AS t(tier text, period text, value numeric, price numeric))
        UNION ALL
        (SELECT tier, period, value::numeric(10,3), price::numeric(10,3)
         FROM jsonb_to_recordset(_targets) AS t(tier text, period text, value numeric, price numeric)
         EXCEPT SELECT tier, period, value, price FROM public.promotion_targets WHERE promotion_id = v_id)
      )
    ) THEN
      RAISE EXCEPTION 'PROMO_LOCKED';
    END IF;

    UPDATE public.promotions SET
      internal_name = _data->>'internal_name',
      title_ar = _data->>'title_ar',
      title_en = NULLIF(_data->>'title_en', ''),
      description_ar = COALESCE(_data->>'description_ar', ''),
      description_en = NULLIF(_data->>'description_en', ''),
      discount_type = v_type,
      audience = COALESCE(_data->>'audience', 'all'),
      max_uses_per_user = (_data->>'max_uses_per_user')::int,
      starts_at = (_data->>'starts_at')::timestamptz,
      ends_at = (_data->>'ends_at')::timestamptz,
      updated_at = now()
    WHERE id = v_id;
    DELETE FROM public.promotion_targets WHERE promotion_id = v_id;
  ELSE
    INSERT INTO public.promotions (
      internal_name, title_ar, title_en, description_ar, description_en, discount_type,
      audience, max_uses_per_user, starts_at, ends_at, paused_at, created_by
    ) VALUES (
      _data->>'internal_name', _data->>'title_ar', NULLIF(_data->>'title_en', ''),
      COALESCE(_data->>'description_ar', ''), NULLIF(_data->>'description_en', ''), v_type,
      COALESCE(_data->>'audience', 'all'), (_data->>'max_uses_per_user')::int,
      (_data->>'starts_at')::timestamptz, (_data->>'ends_at')::timestamptz,
      CASE WHEN (_data->>'paused')::boolean THEN now() END, _actor
    ) RETURNING id INTO v_id;
  END IF;

  INSERT INTO public.promotion_targets (promotion_id, tier, period, value, price, zbooni_url)
  SELECT v_id, t.tier, t.period, t.value, t.price, btrim(t.zbooni_url)
  FROM jsonb_to_recordset(_targets) AS t(tier text, period text, value numeric, price numeric, zbooni_url text);

  IF public.promotion_has_overlap(v_id) THEN RAISE EXCEPTION 'PROMO_OVERLAP'; END IF;

  INSERT INTO public.audit_logs (action, actor_id, entity_type, entity_id, after_data)
  VALUES (CASE WHEN _id IS NULL THEN 'promotion.create' ELSE 'promotion.update' END,
          _actor, 'promotion', v_id, jsonb_build_object('data', _data, 'targets', _targets));
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_promotion_state(_id uuid, _action text, _actor uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v public.promotions%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('promotions'));
  SELECT * INTO v FROM public.promotions WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROMO_NOT_FOUND'; END IF;
  IF v.archived_at IS NOT NULL THEN RAISE EXCEPTION 'PROMO_ARCHIVED'; END IF;

  IF _action = 'pause' THEN
    UPDATE public.promotions SET paused_at = COALESCE(paused_at, now()), updated_at = now() WHERE id = _id;
  ELSIF _action = 'resume' THEN
    UPDATE public.promotions SET paused_at = NULL, updated_at = now() WHERE id = _id;
    IF public.promotion_has_overlap(_id) THEN RAISE EXCEPTION 'PROMO_OVERLAP'; END IF;
  ELSIF _action = 'archive' THEN
    IF v.ends_at > now() AND v.paused_at IS NULL THEN RAISE EXCEPTION 'PROMO_STILL_RUNNING'; END IF;
    UPDATE public.promotions SET archived_at = now(), updated_at = now() WHERE id = _id;
  ELSE
    RAISE EXCEPTION 'PROMO_BAD_ACTION';
  END IF;

  INSERT INTO public.audit_logs (action, actor_id, entity_type, entity_id, after_data)
  VALUES ('promotion.' || _action, _actor, 'promotion', _id, '{}'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.promotion_has_overlap(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_promotion(uuid, jsonb, jsonb, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_promotion_state(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.promotion_has_overlap(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.save_promotion(uuid, jsonb, jsonb, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.set_promotion_state(uuid, text, uuid) TO service_role;

COMMIT;
