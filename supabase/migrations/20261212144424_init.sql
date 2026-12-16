-- Multi-business identity platform: initial schema.
-- Public visitors use the anon role and can read published content only.

create type public.member_role as enum ('owner', 'editor');
create type public.publish_status as enum ('draft', 'published', 'archived');
create type public.document_type as enum ('catalogue', 'brochure', 'company_profile', 'certification', 'other');
create type public.offering_kind as enum ('product', 'service');

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.account_members (
  account_id uuid not null references public.accounts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.member_role not null default 'editor',
  primary key (account_id, user_id)
);

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts on delete cascade,
  handle text not null unique,
  full_name text not null,
  designation text,
  headline text,
  statement text,
  group_name text,
  background text,
  interests text[] not null default '{}',
  achievements jsonb not null default '[]',
  photo_path text,
  phone text,
  whatsapp text,
  email text,
  linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://'),
  office_address text,
  status public.publish_status not null default 'draft',
  updated_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
    check (slug not in ('admin', 'api', 'login', 'logout', 'vcard', 'documents', 'brand', 'settings', 'files')),
  company_name text not null,
  monogram text check (char_length(monogram) <= 3),
  tagline text,
  description text,
  about text,
  industry text,
  highlights text[] not null default '{}',
  offerings_title text,
  certifications text[] not null default '{}',
  logo_path text,
  banner_path text,
  website text check (website is null or website ~ '^https://'),
  email text,
  phone text,
  whatsapp text,
  address text,
  maps_url text check (maps_url is null or maps_url ~ '^https://'),
  brand_primary_colour text not null default '#c9ab75' check (brand_primary_colour ~ '^#[0-9a-fA-F]{6}$'),
  brand_secondary_colour text not null default '#0c1430' check (brand_secondary_colour ~ '^#[0-9a-fA-F]{6}$'),
  status public.publish_status not null default 'draft',
  show_on_master_profile boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.businesses (account_id, sort_order);

create table public.business_links (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  platform text not null,
  url text not null check (url ~ '^https://'),
  sort_order integer not null default 0
);
create index on public.business_links (business_id);

create table public.business_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  document_name text not null,
  document_type public.document_type not null default 'other',
  file_path text not null,
  file_size bigint,
  is_public boolean not null default false,
  sort_order integer not null default 0
);
create index on public.business_documents (business_id);
create index on public.business_documents (file_path);

create table public.business_offerings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  kind public.offering_kind not null default 'service',
  name text not null,
  description text,
  image_path text,
  sort_order integer not null default 0
);
create index on public.business_offerings (business_id);

create table public.analytics_events (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.accounts on delete cascade,
  business_id uuid references public.businesses on delete cascade,
  event_type text not null check (event_type in ('view', 'call', 'whatsapp', 'email', 'website', 'download', 'vcard', 'share')),
  source text check (char_length(source) <= 40),
  occurred_at timestamptz not null default now()
);
create index on public.analytics_events (account_id, occurred_at);

-- Membership test used by the policies. security definer avoids policy recursion.
create function public.is_member(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.account_members m
    where m.account_id = target and m.user_id = (select auth.uid())
  );
$$;

create function public.is_owner(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.account_members m
    where m.account_id = target and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

alter table public.accounts enable row level security;
alter table public.account_members enable row level security;
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_links enable row level security;
alter table public.business_documents enable row level security;
alter table public.business_offerings enable row level security;
alter table public.analytics_events enable row level security;

-- Accounts and memberships are managed with the service role only.
create policy "members read their account" on public.accounts
  for select to authenticated using (public.is_member(id));
create policy "users read their memberships" on public.account_members
  for select to authenticated using (user_id = (select auth.uid()));

create policy "public reads published profiles" on public.profiles
  for select to anon, authenticated using (status = 'published');
create policy "members manage profiles" on public.profiles
  for all to authenticated using (public.is_member(account_id)) with check (public.is_member(account_id));

create policy "public reads published businesses" on public.businesses
  for select to anon, authenticated using (status = 'published');
create policy "members read businesses" on public.businesses
  for select to authenticated using (public.is_member(account_id));
create policy "members add businesses" on public.businesses
  for insert to authenticated with check (public.is_member(account_id));
create policy "members change businesses" on public.businesses
  for update to authenticated using (public.is_member(account_id)) with check (public.is_member(account_id));
create policy "owners delete businesses" on public.businesses
  for delete to authenticated using (public.is_owner(account_id));

create policy "public reads published links" on public.business_links
  for select to anon, authenticated using (
    exists (select 1 from public.businesses b where b.id = business_id and b.status = 'published'));
create policy "members manage links" on public.business_links
  for all to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and public.is_member(b.account_id)))
  with check (exists (select 1 from public.businesses b where b.id = business_id and public.is_member(b.account_id)));

create policy "public reads published documents" on public.business_documents
  for select to anon, authenticated using (
    is_public and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'published'));
create policy "members manage documents" on public.business_documents
  for all to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and public.is_member(b.account_id)))
  with check (exists (select 1 from public.businesses b
    where b.id = business_id and public.is_member(b.account_id) and split_part(file_path, '/', 1) = b.account_id::text));

create policy "public reads published offerings" on public.business_offerings
  for select to anon, authenticated using (
    exists (select 1 from public.businesses b where b.id = business_id and b.status = 'published'));
create policy "members manage offerings" on public.business_offerings
  for all to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and public.is_member(b.account_id)))
  with check (exists (select 1 from public.businesses b where b.id = business_id and public.is_member(b.account_id)));

create policy "members read analytics" on public.analytics_events
  for select to authenticated using (public.is_member(account_id));

-- The only way a visitor can write anything.
create function public.record_event(target_slug text, kind text, origin text default null) returns void
language sql security definer set search_path = ''
as $$
  insert into public.analytics_events (account_id, business_id, event_type, source)
  select b.account_id, b.id, kind, left(origin, 40)
  from public.businesses b
  where b.slug = target_slug and b.status = 'published';
$$;

create function public.record_profile_view(target_handle text) returns void
language sql security definer set search_path = ''
as $$
  insert into public.analytics_events (account_id, event_type)
  select p.account_id, 'view' from public.profiles p
  where p.handle = target_handle and p.status = 'published';
$$;

-- Table privileges, stated rather than left to project defaults. Row Level Security still applies.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles, public.businesses, public.business_links, public.business_documents, public.business_offerings to anon;
grant select on public.accounts, public.account_members, public.analytics_events to authenticated;
grant select, insert, update, delete on public.profiles, public.businesses, public.business_links, public.business_documents, public.business_offerings to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.record_event(text, text, text), public.record_profile_view(text) to anon, authenticated;

-- Storage. Object paths start with the account id: {account_id}/{business_id}/{file}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('brand-assets', 'brand-assets', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('documents', 'documents', false, 20971520, array['application/pdf']);

create policy "members manage files" on storage.objects
  for all to authenticated
  using (bucket_id in ('brand-assets', 'documents')
         and exists (select 1 from public.account_members m
                     where m.user_id = (select auth.uid()) and m.account_id::text = (storage.foldername(name))[1]))
  with check (bucket_id in ('brand-assets', 'documents')
         and exists (select 1 from public.account_members m
                     where m.user_id = (select auth.uid()) and m.account_id::text = (storage.foldername(name))[1]));

create policy "public reads published document files" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'documents' and exists (
      select 1 from public.business_documents d
      join public.businesses b on b.id = d.business_id
      where d.file_path = storage.objects.name and d.is_public and b.status = 'published'
        and (storage.foldername(storage.objects.name))[1] = b.account_id::text));
