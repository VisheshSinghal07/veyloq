-- Details that visitors choose to leave for a page's owner.
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts on delete cascade,
  business_id uuid references public.businesses on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  phone text check (char_length(phone) <= 30),
  email text check (char_length(email) <= 200),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  check (phone is not null or email is not null)
);
create index on public.leads (account_id, created_at);
alter table public.leads enable row level security;
create policy "members read their leads" on public.leads for select to authenticated using (public.is_member(account_id));
create policy "members delete their leads" on public.leads for delete to authenticated using (public.is_member(account_id));
revoke all on public.leads from anon, authenticated;
grant select, delete on public.leads to authenticated;
grant all on public.leads to service_role;

-- The only way to add one. Needs the number of a published page, and is limited per owner.
create function public.send_lead(target_number text, visitor_name text, visitor_phone text default null,
  visitor_email text default null, visitor_note text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  owner uuid;
  company uuid;
begin
  select b.account_id, b.id into owner, company from public.businesses b where b.slug = target_number and b.status = 'published';
  if owner is null then
    select p.account_id into owner from public.profiles p where p.handle = target_number and p.status = 'published';
  end if;
  if owner is null then
    raise exception 'This page is not available';
  end if;
  if (select count(*) from public.leads where account_id = owner and created_at > now() - interval '1 hour') >= 30
    or (select count(*) from public.leads where account_id = owner) >= 2000 then
    raise exception 'This page cannot take more details right now';
  end if;
  insert into public.leads (account_id, business_id, name, phone, email, note)
  values (owner, company, trim(visitor_name), nullif(trim(visitor_phone), ''), nullif(trim(visitor_email), ''), nullif(trim(visitor_note), ''));
end;
$$;
revoke execute on function public.send_lead(text, text, text, text, text) from public;
grant execute on function public.send_lead(text, text, text, text, text) to anon, authenticated;

-- Taps on a public page's buttons, for the page's owner. No visitor identity is kept.
create function public.record_tap(target_number text, kind text) returns void
language sql security definer set search_path = ''
as $$
  insert into public.analytics_events (account_id, business_id, event_type)
  select found.account_id, found.business_id, kind from (
    select b.account_id, b.id as business_id from public.businesses b where b.slug = target_number and b.status = 'published'
    union all
    select p.account_id, null from public.profiles p where p.handle = target_number and p.status = 'published'
  ) found
  where kind in ('call', 'whatsapp', 'email', 'website', 'download', 'vcard', 'share')
  limit 1;
$$;
revoke execute on function public.record_tap(text, text) from public;
grant execute on function public.record_tap(text, text) to anon, authenticated;

-- A person removes their own sign-in. An account they alone own goes with them, pages and all.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'Sign in first';
  end if;
  delete from public.accounts a
  where exists (select 1 from public.account_members m where m.account_id = a.id and m.user_id = caller and m.role = 'owner')
    and not exists (select 1 from public.account_members m where m.account_id = a.id and m.user_id <> caller and m.role = 'owner');
  delete from auth.users where id = caller;
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- The opening animation made visitors wait, so it is now off unless an owner turns it on.
alter table public.site_themes alter column intro set default false;
update public.site_themes set intro = false;
