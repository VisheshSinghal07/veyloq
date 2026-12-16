-- A gallery for each company. Product photos use the image_path column the offerings already have.
alter table public.businesses add column gallery jsonb not null default '[]'
  check (jsonb_typeof(gallery) = 'array' and jsonb_array_length(gallery) <= 24);

-- Team members, each with a card of their own, managed by the company's owner.
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts on delete cascade,
  business_id uuid not null references public.businesses on delete cascade,
  number text not null unique default public.new_link_number() check (number ~ '^[0-9]{10}$'),
  name text not null check (char_length(name) between 1 and 80),
  designation text check (char_length(designation) <= 120),
  phone text check (char_length(phone) <= 30),
  whatsapp text check (char_length(whatsapp) <= 30),
  email text check (char_length(email) <= 200),
  linkedin_url text check (char_length(linkedin_url) <= 300),
  photo_path text,
  published boolean not null default true,
  show_on_company boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.team_members (business_id);
alter table public.team_members enable row level security;
create policy "members manage their team" on public.team_members for all to authenticated
  using (public.is_member(account_id))
  with check (public.is_member(account_id)
    and exists (select 1 from public.businesses b where b.id = business_id and b.account_id = team_members.account_id));
revoke all on public.team_members from anon, authenticated;
grant select, insert, update, delete on public.team_members to authenticated;
grant all on public.team_members to service_role;

create function public.limit_team() returns trigger language plpgsql set search_path = ''
as $$
begin
  if (select count(*) from public.team_members where business_id = new.business_id) >= 100 then
    raise exception 'A company can have up to 100 team members';
  end if;
  return new;
end;
$$;
create trigger limit_team before insert on public.team_members for each row execute function public.limit_team();

-- A company page lists only the team members its owner chose to show there.
create or replace function public.company_json(b public.businesses) returns jsonb
language sql stable set search_path = ''
as $$
  select to_jsonb(b) || jsonb_build_object(
    'owner_name', case when coalesce(b.designation, '') <> '' then
      (select p.full_name from public.profiles p where p.account_id = b.account_id limit 1) end,
    'business_links', coalesce((select jsonb_agg(to_jsonb(l)) from public.business_links l where l.business_id = b.id), '[]'::jsonb),
    'business_offerings', coalesce((select jsonb_agg(to_jsonb(o)) from public.business_offerings o where o.business_id = b.id), '[]'::jsonb),
    'business_documents', coalesce((select jsonb_agg(to_jsonb(d)) from public.business_documents d where d.business_id = b.id and d.is_public), '[]'::jsonb),
    'team_members', coalesce((select jsonb_agg(jsonb_build_object('number', t.number, 'name', t.name, 'designation', t.designation,
        'photo_path', t.photo_path, 'published', t.published, 'show_on_company', t.show_on_company) order by t.created_at)
      from public.team_members t where t.business_id = b.id and t.published and t.show_on_company), '[]'::jsonb));
$$;

-- One card, only while both the card and its company are published.
create function public.public_member(target_number text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select to_jsonb(t) || jsonb_build_object('company', jsonb_build_object(
    'slug', b.slug, 'company_name', b.company_name, 'monogram', b.monogram, 'tagline', b.tagline,
    'logo_path', b.logo_path, 'website', b.website, 'address', b.address, 'maps_url', b.maps_url,
    'brand_primary_colour', b.brand_primary_colour, 'brand_secondary_colour', b.brand_secondary_colour))
  from public.team_members t join public.businesses b on b.id = t.business_id
  where t.number = target_number and t.published and b.status = 'published';
$$;
revoke execute on function public.public_member(text) from public;
grant execute on function public.public_member(text) to anon, authenticated;

-- Which owner a published page belongs to. Used only by the two functions below.
create function public.page_owner(target_number text) returns table (account_id uuid, business_id uuid)
language sql stable set search_path = ''
as $$
  select b.account_id, b.id from public.businesses b where b.slug = target_number and b.status = 'published'
  union all
  select p.account_id, null::uuid from public.profiles p where p.handle = target_number and p.status = 'published'
  union all
  select t.account_id, t.business_id from public.team_members t join public.businesses b on b.id = t.business_id
    where t.number = target_number and t.published and b.status = 'published'
  limit 1;
$$;
revoke execute on function public.page_owner(text) from public, anon, authenticated;

-- Contacts can now also come from a scanned paper card.
alter table public.leads add column source text not null default 'visitor' check (source in ('visitor', 'scan'));
create policy "members add scanned contacts" on public.leads for insert to authenticated
  with check (public.is_member(account_id) and source = 'scan' and business_id is null);
grant insert on public.leads to authenticated;

create or replace function public.send_lead(target_number text, visitor_name text, visitor_phone text default null,
  visitor_email text default null, visitor_note text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  owner uuid;
  company uuid;
begin
  select o.account_id, o.business_id into owner, company from public.page_owner(target_number) o;
  if owner is null then
    raise exception 'This page is not available';
  end if;
  if (select count(*) from public.leads where account_id = owner and source = 'visitor' and created_at > now() - interval '1 hour') >= 30
    or (select count(*) from public.leads where account_id = owner and source = 'visitor') >= 2000 then
    raise exception 'This page cannot take more details right now';
  end if;
  insert into public.leads (account_id, business_id, name, phone, email, note)
  values (owner, company, trim(visitor_name), nullif(trim(visitor_phone), ''), nullif(trim(visitor_email), ''), nullif(trim(visitor_note), ''));
end;
$$;

-- Team cards have no visit counter of their own, so 'view' is accepted here for them.
create or replace function public.record_tap(target_number text, kind text) returns void
language sql security definer set search_path = ''
as $$
  insert into public.analytics_events (account_id, business_id, event_type)
  select o.account_id, o.business_id, kind from public.page_owner(target_number) o
  where kind in ('view', 'call', 'whatsapp', 'email', 'website', 'download', 'vcard', 'share');
$$;

alter table public.saved_pages drop constraint saved_pages_kind_check,
  add constraint saved_pages_kind_check check (kind in ('profile', 'company', 'member'));
