-- One visitor's address cannot fill a page's contact list, and one account cannot fill the storage.

-- Only a hash of the address, and only for an hour. No one can read this table.
create table public.lead_senders (
  account_id uuid not null references public.accounts on delete cascade,
  sender text not null,
  sent_at timestamptz not null default now()
);
create index on public.lead_senders (account_id, sender);
create index on public.lead_senders (sent_at);
alter table public.lead_senders enable row level security;
revoke all on public.lead_senders from anon, authenticated;
grant all on public.lead_senders to service_role;

create or replace function public.send_lead(target_number text, visitor_name text, visitor_phone text default null,
  visitor_email text default null, visitor_note text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  owner uuid;
  company uuid;
  headers json := nullif(current_setting('request.headers', true), '')::json;
  -- Cloudflare, in front of Supabase, sets the first header and visitors cannot forge it.
  -- The last entry of the second is the one added by the nearest proxy.
  address text := md5(coalesce(headers ->> 'cf-connecting-ip', regexp_replace(headers ->> 'x-forwarded-for', '^.*,\s*', ''), ''));
begin
  select o.account_id, o.business_id into owner, company from public.page_owner(target_number) o;
  if owner is null then
    raise exception 'This page is not available';
  end if;
  -- One at a time for each owner, so that requests sent together are all counted.
  perform pg_advisory_xact_lock(hashtext('lead:' || owner::text));
  delete from public.lead_senders where sent_at < now() - interval '1 hour';
  -- Ten, because visitors at one event often share an address.
  if (select count(*) from public.lead_senders where account_id = owner and sender = address) >= 10
    or (select count(*) from public.leads where account_id = owner and source = 'visitor' and created_at > now() - interval '1 hour') >= 30
    or (select count(*) from public.leads where account_id = owner and source = 'visitor') >= 2000 then
    raise exception 'This page cannot take more details right now';
  end if;
  insert into public.lead_senders (account_id, sender) values (owner, address);
  insert into public.leads (account_id, business_id, name, phone, email, note)
  values (owner, company, trim(visitor_name), nullif(trim(visitor_phone), ''), nullif(trim(visitor_email), ''), nullif(trim(visitor_note), ''));
end;
$$;

-- 200 MB or 500 files for each account folder, across both buckets.
-- shortcut: uploads sent at the same moment can pass the line together; count in a trigger if that happens.
create function public.storage_room(object_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select count(*) < 500 and coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 200 * 1024 * 1024
  from storage.objects o
  where o.bucket_id in ('brand-assets', 'documents') and o.name like split_part(object_name, '/', 1) || '/%';
$$;
revoke execute on function public.storage_room(text) from public, anon;
grant execute on function public.storage_room(text) to authenticated;
create policy "accounts have a storage limit" on storage.objects
  as restrictive for insert to authenticated with check (public.storage_room(name));

-- A team member's link must be a web address, like every other link.
update public.team_members set linkedin_url = null where linkedin_url !~ '^https://';
alter table public.team_members add constraint team_members_linkedin_https check (linkedin_url is null or linkedin_url ~ '^https://');
