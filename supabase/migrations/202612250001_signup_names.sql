-- Existing profiles keep their names, including anyone who chose "Gift explorer".
alter table public.profiles add column if not exists name_pending boolean not null default false;
grant update (name_pending) on public.profiles to authenticated;

-- The existing after-insert trigger runs once, including when email confirmation is on.
-- Only an explicitly chosen name goes into the public table. OAuth names stay in Auth.
create or replace function private.create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  chosen text;
begin
  if new.raw_app_meta_data ->> 'provider' = 'email'
     and jsonb_typeof(new.raw_user_meta_data -> 'display_name') = 'string' then
    chosen := btrim(new.raw_user_meta_data ->> 'display_name');
  end if;

  if char_length(chosen) between 2 and 60 and chosen !~ '[@[:cntrl:]]' then
    insert into public.profiles(id, display_name) values (new.id, chosen)
    on conflict (id) do nothing;
  else
    insert into public.profiles(id, name_pending) values (new.id, true)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function private.create_profile() from public, anon, authenticated;
