-- Page addresses are random 10-digit numbers, and a visitor must know the number to read a page.
-- This file only adds things; the next one removes the old public access.

-- Taken from a random UUID (its first 48 bits are random), so it cannot be predicted.
create function public.new_link_number() returns text
language sql volatile set search_path = ''
as $$
  select (1000000000 + (('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))::bit(48)::bigint % 9000000000))::text;
$$;
revoke execute on function public.new_link_number() from public, anon;
grant execute on function public.new_link_number() to authenticated, service_role;

alter table public.businesses drop constraint if exists businesses_slug_check, drop constraint if exists businesses_slug_check1,
  drop constraint if exists businesses_slug_reserved;
alter table public.profiles drop constraint if exists profiles_handle_format;

update public.businesses set slug = public.new_link_number();
update public.profiles set handle = public.new_link_number();

alter table public.businesses alter column slug set default public.new_link_number(),
  add constraint businesses_slug_number check (slug ~ '^[0-9]{10}$');
alter table public.profiles alter column handle set default public.new_link_number(),
  add constraint profiles_handle_number check (handle ~ '^[0-9]{10}$');

-- Account setup no longer asks for a link.
create function public.create_my_account(display_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  new_account uuid;
  clean_name text := trim(display_name);
begin
  if caller is null then
    raise exception 'Sign in first';
  end if;
  if char_length(clean_name) not between 1 and 80 then
    raise exception 'Enter a name of up to 80 characters';
  end if;
  -- Stops two simultaneous requests from creating two accounts.
  perform pg_advisory_xact_lock(hashtext(caller::text));
  select account_id into new_account from public.account_members where user_id = caller limit 1;
  if new_account is not null then
    return new_account;
  end if;
  insert into public.accounts (name) values (clean_name) returning id into new_account;
  insert into public.account_members (account_id, user_id, role) values (new_account, caller, 'owner');
  insert into public.profiles (account_id, full_name) values (new_account, clean_name);
  return new_account;
end;
$$;
revoke execute on function public.create_my_account(text) from public, anon;
grant execute on function public.create_my_account(text) to authenticated;

-- Visitor reads. Each needs the exact number or id, so nothing can be listed.
create function public.company_json(b public.businesses) returns jsonb
language sql stable set search_path = ''
as $$
  select to_jsonb(b) || jsonb_build_object(
    'business_links', coalesce((select jsonb_agg(to_jsonb(l)) from public.business_links l where l.business_id = b.id), '[]'::jsonb),
    'business_offerings', coalesce((select jsonb_agg(to_jsonb(o)) from public.business_offerings o where o.business_id = b.id), '[]'::jsonb),
    'business_documents', coalesce((select jsonb_agg(to_jsonb(d)) from public.business_documents d where d.business_id = b.id and d.is_public), '[]'::jsonb));
$$;
revoke execute on function public.company_json(public.businesses) from public, anon, authenticated;

create function public.public_company(target_slug text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select public.company_json(b) from public.businesses b where b.slug = target_slug and b.status = 'published';
$$;

create function public.public_profile(target_handle text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select to_jsonb(p) from public.profiles p where p.handle = target_handle and p.status = 'published';
$$;

create function public.public_featured(target_handle text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(public.company_json(b) order by b.sort_order, b.created_at), '[]'::jsonb)
  from public.profiles p
  join public.businesses b on b.account_id = p.account_id and b.status = 'published' and b.show_on_master_profile
  where p.handle = target_handle and p.status = 'published';
$$;

create function public.public_theme(target_account uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select to_jsonb(t) from public.site_themes t
  where t.account_id = target_account
    and (exists (select 1 from public.profiles p where p.account_id = t.account_id and p.status = 'published')
      or exists (select 1 from public.businesses b where b.account_id = t.account_id and b.status = 'published'));
$$;

create function public.public_document(target uuid) returns table (file_path text, document_name text)
language sql stable security definer set search_path = ''
as $$
  select d.file_path, d.document_name from public.business_documents d
  join public.businesses b on b.id = d.business_id
  where d.id = target and d.is_public and b.status = 'published';
$$;

create function public.is_public_file(object_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.business_documents d
    join public.businesses b on b.id = d.business_id
    where d.file_path = object_name and d.is_public and b.status = 'published'
      and split_part(object_name, '/', 1) = b.account_id::text);
$$;

revoke execute on function public.public_company(text), public.public_profile(text), public.public_featured(text),
  public.public_theme(uuid), public.public_document(uuid), public.is_public_file(text) from public;
grant execute on function public.public_company(text), public.public_profile(text), public.public_featured(text),
  public.public_theme(uuid), public.public_document(uuid), public.is_public_file(text) to anon, authenticated;

-- A visitor may sign a link to a file they know the path of, but not list the files.
drop policy "public reads published document files" on storage.objects;
create policy "public reads published document files" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'documents' and storage.operation() = 'storage.object.sign' and public.is_public_file(name));
