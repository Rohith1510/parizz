-- Retire translation caches and operational delivery logs only.
-- Gifts, profiles, saves, reports, experiments and storage are preserved.
begin;
create or replace function private.protect_gift() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='INSERT' then
    if (select auth.uid()) is not null and new.author_id<>(select auth.uid()) then raise exception 'row-level security: author does not match session'; end if;
    if not public.consume_rate_limit('publish:'||new.author_id, 10, 3600) then raise exception 'Publishing limit reached. Try again in an hour.'; end if;
    perform 1 from public.photo_uploads where path=new.photo_path and user_id=new.author_id for update;
    if split_part(new.photo_path,'/',1) <> new.author_id::text or not found then
      raise exception 'Photo does not belong to this account';
    end if;
  else
    new.updated_at=now();
    if (new.title,new.description,new.reaction,new.original_language) is distinct from (old.title,old.description,old.reaction,old.original_language) then
      new.content_version=old.content_version+1;
    end if;
    if new.photo_path<>old.photo_path then
      perform 1 from public.photo_uploads where path=new.photo_path and user_id=new.author_id for update;
      if split_part(new.photo_path,'/',1) <> new.author_id::text or not found then raise exception 'Photo does not belong to this account'; end if;
      insert into public.photo_deletions(path) values(old.photo_path) on conflict do nothing;
    end if;
  end if;
  return new;
end; $$;

drop function if exists public.claim_translation(uuid,text,integer);
drop function if exists public.queue_incident(text,text,text,text);
drop table if exists public.gift_translations;
drop table if exists public.translation_leases;
drop table if exists public.operational_incidents;
commit;
