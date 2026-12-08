-- Offer analytics, aggregated in the database (PostgREST caps selects at 1000 rows).
-- views: one per browser per offer per Amman day. viewers: distinct browsers.
-- starts: every payment row of the offer. subscriptions/revenue/discount: approved only.
CREATE OR REPLACE FUNCTION public.promotion_stats()
RETURNS TABLE (
  promotion_id uuid,
  views bigint,
  viewers bigint,
  clicks bigint,
  starts bigint,
  subscriptions bigint,
  revenue numeric,
  discount numeric
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, e.views, e.viewers, e.clicks, s.starts, s.subscriptions, s.revenue, s.discount
  FROM public.promotions p
  CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE type = 'view') AS views,
           count(DISTINCT session_key) FILTER (WHERE type = 'view') AS viewers,
           count(*) FILTER (WHERE type = 'click') AS clicks
    FROM public.promotion_events WHERE promotion_id = p.id
  ) e
  CROSS JOIN LATERAL (
    SELECT count(*) AS starts,
           count(*) FILTER (WHERE status = 'approved') AS subscriptions,
           coalesce(sum(amount) FILTER (WHERE status = 'approved'), 0) AS revenue,
           coalesce(sum(discount_amount) FILTER (WHERE status = 'approved'), 0) AS discount
    FROM public.subscription_payments WHERE promotion_id = p.id
  ) s;
$$;

REVOKE ALL ON FUNCTION public.promotion_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.promotion_stats() TO service_role;
