-- Anyone can report a view or a tap, so one owner only takes so many an hour.
-- Anything past that is quietly dropped, so visitors never see an error.
create function public.limit_events() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.analytics_events
      where account_id = new.account_id and occurred_at > now() - interval '1 hour') >= 1000 then
    return null;
  end if;
  return new;
end;
$$;
revoke execute on function public.limit_events() from public, anon, authenticated;
create trigger limit_events before insert on public.analytics_events for each row execute function public.limit_events();
