-- اختبار قبول المرحلة 2. شغّليه في محرر SQL (التطوير). ينتهي دائماً بخطأ
-- يحمل التقرير، فيُلغى كل ما أُدخل تلقائياً ولا يبقى أي صف.
DO $test$
DECLARE
  r text := '';
  actor uuid := gen_random_uuid();
  a uuid;
  b uuid;
  d jsonb := jsonb_build_object('internal_name','t','title_ar','t','discount_type','price','max_uses_per_user',1,
                                'starts_at', now() - interval '1 day', 'ends_at', now() + interval '1 day');
  tg jsonb := '[{"tier":"pro","period":"yearly","value":160,"price":160,"zbooni_url":"https://memoriaa.zbooni.com/products/x"}]';
  fails int := 0;

  -- كل حالة: نتوقع أن يرفضها الاستعلام برسالة تحتوي النص المتوقع
  cases text[][];
  i int;
BEGIN
  a := public.save_promotion(NULL, d, tg, actor);
  r := r || E'\nok create';

  cases := ARRAY[
    ['overlap',        format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d, tg, actor), 'PROMO_OVERLAP'],
    ['bad url',        format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d, replace(tg::text,'memoriaa.zbooni.com','evil.com'), actor), 'zbooni_url'],
    ['zero price',     format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d, replace(tg::text,'"price": 160','"price": 0'), actor), 'price'],
    ['bad percent',    format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d || '{"discount_type":"percent"}', tg, actor), 'PROMO_BAD_PERCENT'],
    ['no targets',     format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d, '[]', actor), 'PROMO_NO_TARGETS'],
    ['end<start',      format('SELECT public.save_promotion(NULL, %L::jsonb, %L::jsonb, %L)', d || jsonb_build_object('ends_at', now() - interval '2 day'), tg, actor), 'promotions_range'],
    ['archive running',format('SELECT public.set_promotion_state(%L, %L, %L)', a, 'archive', actor), 'PROMO_STILL_RUNNING']
  ];
  FOR i IN 1 .. array_length(cases, 1) LOOP
    BEGIN
      EXECUTE cases[i][2];
      r := r || E'\nFAIL ' || cases[i][1] || ' (accepted)'; fails := fails + 1;
    EXCEPTION WHEN OTHERS THEN
      IF position(cases[i][3] in SQLERRM) > 0 THEN r := r || E'\nok reject ' || cases[i][1];
      ELSE r := r || E'\nFAIL ' || cases[i][1] || ': ' || SQLERRM; fails := fails + 1; END IF;
    END;
  END LOOP;

  -- موقوف لا يتعارض، واستئنافه يعيد الفحص
  b := public.save_promotion(NULL, d || '{"paused":true}', tg, actor);
  r := r || E'\nok paused duplicate allowed';
  BEGIN
    PERFORM public.set_promotion_state(b, 'resume', actor);
    r := r || E'\nFAIL resume overlap accepted'; fails := fails + 1;
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%PROMO_OVERLAP%' THEN r := r || E'\nok reject resume overlap';
    ELSE r := r || E'\nFAIL resume: ' || SQLERRM; fails := fails + 1; END IF;
  END;

  -- القفل بعد الاستخدام: السعر ممنوع، التمديد والنص ورابط زبوني مسموحة
  INSERT INTO public.subscription_payments (photographer_id, amount, method, status, period_months, tier, promotion_id)
  VALUES (actor, 160, 'zbooni', 'pending', 12, 'pro', a);
  BEGIN
    PERFORM public.save_promotion(a, d, replace(tg::text,'"price": 160','"price": 150')::jsonb, actor);
    r := r || E'\nFAIL locked price changed'; fails := fails + 1;
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%PROMO_LOCKED%' THEN r := r || E'\nok reject locked price';
    ELSE r := r || E'\nFAIL lock: ' || SQLERRM; fails := fails + 1; END IF;
  END;
  BEGIN
    PERFORM public.save_promotion(a, d || jsonb_build_object('title_ar','جديد','ends_at', now() + interval '9 day'),
                                  replace(tg::text,'/products/x','/products/y')::jsonb, actor);
    r := r || E'\nok extend used offer';
  EXCEPTION WHEN OTHERS THEN
    r := r || E'\nFAIL extend: ' || SQLERRM; fails := fails + 1;
  END;
  IF (SELECT amount FROM public.subscription_payments WHERE promotion_id = a) = 160
    THEN r := r || E'\nok old payment untouched'; ELSE r := r || E'\nFAIL payment changed'; fails := fails + 1; END IF;
  BEGIN
    DELETE FROM public.promotions WHERE id = a;
    r := r || E'\nFAIL used offer deleted'; fails := fails + 1;
  EXCEPTION WHEN foreign_key_violation THEN r := r || E'\nok reject delete used';
  END;

  -- الصلاحيات
  IF has_table_privilege('anon','public.promotions','SELECT') OR has_table_privilege('authenticated','public.promotions','SELECT')
     OR has_table_privilege('authenticated','public.promotion_targets','SELECT')
     OR has_table_privilege('authenticated','public.promotion_events','INSERT')
     OR has_function_privilege('authenticated','public.save_promotion(uuid,jsonb,jsonb,uuid)','EXECUTE')
     OR has_function_privilege('anon','public.set_promotion_state(uuid,text,uuid)','EXECUTE')
  THEN r := r || E'\nFAIL client privileges'; fails := fails + 1;
  ELSE r := r || E'\nok no client access'; END IF;

  RAISE EXCEPTION E'REPORT fails=% (rolled back)%', fails, r;
END
$test$;
