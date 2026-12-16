-- Apply only once the site that reads through the public_* functions is live.
-- Visitors can no longer read any table, so nothing can be listed with the public key.

drop policy "public reads published profiles" on public.profiles;
drop policy "public reads published businesses" on public.businesses;
drop policy "public reads published links" on public.business_links;
drop policy "public reads published documents" on public.business_documents;
drop policy "public reads published offerings" on public.business_offerings;
drop policy "public reads themes of published pages" on public.site_themes;

revoke select on public.profiles, public.businesses, public.business_links, public.business_documents,
  public.business_offerings, public.site_themes from anon;

drop function public.create_my_account(text, text);
