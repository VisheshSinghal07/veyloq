-- A page's number is printed on cards and QR codes, so it cannot change once the page exists.
-- Deleting the page or the account is the only way to retire it.
create function public.keep_link_number() returns trigger
language plpgsql set search_path = '' as $$
begin
  if to_jsonb(new) ->> tg_argv[0] is distinct from to_jsonb(old) ->> tg_argv[0] then
    raise exception 'A page link is permanent and cannot be changed';
  end if;
  return new;
end $$;

create trigger profiles_link_is_permanent before update of handle on public.profiles
  for each row execute function public.keep_link_number('handle');
create trigger businesses_link_is_permanent before update of slug on public.businesses
  for each row execute function public.keep_link_number('slug');
create trigger team_members_link_is_permanent before update of number on public.team_members
  for each row execute function public.keep_link_number('number');
