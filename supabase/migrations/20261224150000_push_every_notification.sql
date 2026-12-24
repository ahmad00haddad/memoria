-- Every new in-app notification also goes to the owner's phone (Web Push).
-- Same pattern and secret as notify_booking_changed (Google Calendar).
-- Only the id is sent; the Worker reads the row itself.
create or replace function public.notify_push_on_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A push problem must never roll back the booking/deposit that created the row.
  begin
    if exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
      perform net.http_post(
        url := 'https://memoria-production.ahmad000haddad.workers.dev/api/public/hooks/notification-created',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', public.get_booking_hook_secret()),
        body := jsonb_build_object('notification_id', new.id),
        timeout_milliseconds := 10000
      );
    end if;
  exception when others then
    raise warning 'notify_push_on_notification: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke execute on function public.notify_push_on_notification() from public, anon, authenticated;

drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push
  after insert on public.notifications
  for each row execute function public.notify_push_on_notification();
