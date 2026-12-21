-- The accounts that go when the caller deletes their sign-in: the ones nobody else owns.
-- Asked before deleting, so that only those accounts' files are removed.
create function public.sole_owned_accounts() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.account_id from public.account_members m
  where m.user_id = (select auth.uid()) and m.role = 'owner'
    and not exists (select 1 from public.account_members o
                    where o.account_id = m.account_id and o.user_id <> m.user_id and o.role = 'owner');
$$;
revoke execute on function public.sole_owned_accounts() from public, anon;
grant execute on function public.sole_owned_accounts() to authenticated;
