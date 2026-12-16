-- Self-registration: every new user gets a private account of their own.

-- New paths used by the site cannot be company links.
alter table public.businesses add constraint businesses_slug_reserved
  check (slug not in ('u', 'register', 'auth', 'welcome'));
alter table public.profiles add constraint profiles_handle_format
  check (handle ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(handle) <= 40);

-- The only way to create an account. It always belongs to the caller, and each caller gets one.
create function public.create_my_account(display_name text, wanted_handle text) returns uuid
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
  insert into public.profiles (account_id, handle, full_name) values (new_account, wanted_handle, clean_name);
  return new_account;
end;
$$;
revoke execute on function public.create_my_account(text, text) from public, anon;
grant execute on function public.create_my_account(text, text) to authenticated;

-- Anyone can register, so one account cannot create rows without end.
create function public.enforce_limits() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_table_name = 'businesses' then
    if (select count(*) from public.businesses where account_id = new.account_id) >= 10 then
      raise exception 'An account can have up to 10 companies';
    end if;
  elsif tg_table_name = 'profiles' then
    if exists (select 1 from public.profiles where account_id = new.account_id) then
      raise exception 'An account has one profile';
    end if;
  elsif tg_table_name = 'business_documents' then
    if (select count(*) from public.business_documents where business_id = new.business_id) >= 10 then
      raise exception 'A company can have up to 10 documents';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.enforce_limits() from public, anon, authenticated;
create trigger limit_businesses before insert on public.businesses for each row execute function public.enforce_limits();
create trigger limit_profiles before insert on public.profiles for each row execute function public.enforce_limits();
create trigger limit_documents before insert on public.business_documents for each row execute function public.enforce_limits();
