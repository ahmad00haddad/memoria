-- التحديث الحي للحجوزات والرسائل والإشعارات.
-- من يصله ماذا: سياسات القراءة (RLS) نفسها. الإضافة والتعديل فقط: حدث الحذف لا يمر على السياسات.
ALTER PUBLICATION supabase_realtime SET (publish = 'insert, update');

DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['bookings', 'messages', 'notifications'] LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = format('public.%I', tbl)::regclass) THEN
      RAISE EXCEPTION 'RLS is off on %', tbl;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;

-- الرجوع: ALTER PUBLICATION supabase_realtime DROP TABLE public.bookings, public.messages, public.notifications;
