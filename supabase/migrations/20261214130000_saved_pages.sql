-- Pages a signed-in person has kept. Only the number is stored, so a page that is unpublished
-- or given a new link stops opening for those who saved it.
create table public.saved_pages (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  number text not null check (number ~ '^[0-9]{10}$'),
  kind text not null check (kind in ('profile', 'company')),
  created_at timestamptz not null default now(),
  primary key (user_id, number)
);
alter table public.saved_pages enable row level security;
create policy "people manage their own saved pages" on public.saved_pages
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.saved_pages from anon, authenticated;
grant select, insert, delete on public.saved_pages to authenticated;
grant all on public.saved_pages to service_role;

create function public.limit_saved() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.saved_pages where user_id = new.user_id) >= 200 then
    raise exception 'You can save up to 200 pages';
  end if;
  return new;
end;
$$;
revoke execute on function public.limit_saved() from public, anon, authenticated;
create trigger limit_saved before insert on public.saved_pages for each row execute function public.limit_saved();
