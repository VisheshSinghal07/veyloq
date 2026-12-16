-- How each owner wants visitors to see their pages. No row means the default black and gold.
create table public.site_themes (
  account_id uuid primary key references public.accounts on delete cascade,
  background text not null check (background ~ '^#[0-9a-fA-F]{6}$'),
  accent text not null check (accent ~ '^#[0-9a-fA-F]{6}$'),
  font text not null check (font in ('veyloq', 'classic', 'modern', 'editorial')),
  corners text not null check (corners in ('sharp', 'soft', 'round')),
  intro boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.site_themes enable row level security;

-- Visitors need the colours of anything published, and nothing else.
create policy "public reads themes of published pages" on public.site_themes
  for select to anon, authenticated using (
    exists (select 1 from public.profiles p where p.account_id = site_themes.account_id and p.status = 'published')
    or exists (select 1 from public.businesses b where b.account_id = site_themes.account_id and b.status = 'published'));
create policy "members manage their theme" on public.site_themes
  for all to authenticated using (public.is_member(account_id)) with check (public.is_member(account_id));

revoke all on public.site_themes from anon, authenticated;
grant select on public.site_themes to anon;
grant select, insert, update, delete on public.site_themes to authenticated;
grant all on public.site_themes to service_role;
