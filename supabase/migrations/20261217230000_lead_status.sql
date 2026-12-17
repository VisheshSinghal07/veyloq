-- Where each contact stands, so an owner can see who still needs a reply.
alter table public.leads add column status text not null default 'new' check (status in ('new', 'contacted', 'done'));

-- Only the status may change; the details stay as they were received.
create policy "members update their leads" on public.leads for update to authenticated
  using (public.is_member(account_id)) with check (public.is_member(account_id));
grant update (status) on public.leads to authenticated;
