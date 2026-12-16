-- The owner's role can differ from one company to the next.
alter table public.businesses add column designation text check (char_length(designation) <= 120);

-- A company page names the owner only when a designation was entered for that company.
create or replace function public.company_json(b public.businesses) returns jsonb
language sql stable set search_path = ''
as $$
  select to_jsonb(b) || jsonb_build_object(
    'owner_name', case when coalesce(b.designation, '') <> '' then
      (select p.full_name from public.profiles p where p.account_id = b.account_id limit 1) end,
    'business_links', coalesce((select jsonb_agg(to_jsonb(l)) from public.business_links l where l.business_id = b.id), '[]'::jsonb),
    'business_offerings', coalesce((select jsonb_agg(to_jsonb(o)) from public.business_offerings o where o.business_id = b.id), '[]'::jsonb),
    'business_documents', coalesce((select jsonb_agg(to_jsonb(d)) from public.business_documents d where d.business_id = b.id and d.is_public), '[]'::jsonb));
$$;
