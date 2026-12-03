-- Extend existing finds without changing their cover photos or identities.
begin;
alter table public.gifts
  add column additional_photo_paths text[] not null default '{}',
  add column video_path text,
  add constraint gift_photo_count check (cardinality(additional_photo_paths) <= 4 and array_position(additional_photo_paths,null) is null),
  add constraint gift_video_path check (video_path is null or video_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.mp4$');
create index gifts_additional_photos_idx on public.gifts using gin(additional_photo_paths);
create index gifts_video_idx on public.gifts(video_path) where video_path is not null;
grant insert(additional_photo_paths,video_path),update(additional_photo_paths,video_path) on public.gifts to authenticated;

alter table public.photo_uploads add column bucket text not null default 'gift-photos'
  check(bucket in ('gift-photos','gift-video-uploads','gift-videos'));
alter table public.photo_deletions add column bucket text not null default 'gift-photos'
  check(bucket in ('gift-photos','gift-video-uploads','gift-videos'));
alter table public.photo_deletions add column not_before timestamptz not null default now();
create index photo_deletions_ready_idx on public.photo_deletions(not_before,created_at);
alter table public.photo_deletions drop constraint photo_deletions_pkey;
alter table public.photo_deletions add primary key(bucket,path);

-- A quarantine upload token remains valid for two hours. Delay removal until
-- after expiry so it cannot recreate an object after an early cleanup.
create function private.delay_quarantine_cleanup() returns trigger language plpgsql set search_path='' as $$
begin
 if new.bucket='gift-video-uploads' then new.not_before=greatest(new.not_before,now()+interval '3 hours'); end if;
 return new;
end; $$;
create trigger delay_quarantine_cleanup before insert on public.photo_deletions for each row execute function private.delay_quarantine_cleanup();

create function private.media_in_use(p_path text,p_bucket text) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from public.gifts g where
   (p_bucket='gift-photos' and (g.photo_path=p_path or g.additional_photo_paths @> array[p_path]))
   or (p_bucket='gift-videos' and g.video_path=p_path))
$$;
revoke all on function private.media_in_use(text,text) from public,anon,authenticated,service_role;

create or replace function private.protect_gift() returns trigger
language plpgsql security definer set search_path='' as $$
declare photos text[]; previous_photos text[] := '{}'; p text;
begin
 photos := array_prepend(new.photo_path,new.additional_photo_paths);
 if tg_op='INSERT' then
   if (select auth.uid()) is not null and new.author_id<>(select auth.uid()) then raise exception 'row-level security: author does not match session'; end if;
   if not public.consume_rate_limit('publish:'||new.author_id,10,3600) then raise exception 'Publishing limit reached. Try again in an hour.'; end if;
 else
   previous_photos := array_prepend(old.photo_path,old.additional_photo_paths);
   new.updated_at=now();
   if (new.title,new.description,new.reaction,new.original_language) is distinct from (old.title,old.description,old.reaction,old.original_language) then new.content_version=old.content_version+1; end if;
 end if;
 if cardinality(photos) <> (select count(distinct x) from unnest(photos) x) then raise exception 'Choose distinct photos'; end if;
 -- Acquire multiple upload leases in a stable order to avoid lock inversion.
 for p in select x from unnest(photos) x order by x loop
   if p !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$' or split_part(p,'/',1)<>new.author_id::text then raise exception 'Photo does not belong to this account'; end if;
   if not (p=any(previous_photos)) then
     perform 1 from public.photo_uploads where path=p and user_id=new.author_id and bucket='gift-photos' for update;
     if not found then raise exception 'Photo does not belong to this account'; end if;
   end if;
 end loop;
 if new.video_path is not null then
   if split_part(new.video_path,'/',1)<>new.author_id::text then raise exception 'Video does not belong to this account'; end if;
   if tg_op='INSERT' or new.video_path is distinct from old.video_path then
     perform 1 from public.photo_uploads where path=new.video_path and user_id=new.author_id and bucket='gift-videos' for update;
     if not found then raise exception 'Video has not been validated for this account'; end if;
   end if;
 end if;
 if tg_op='UPDATE' then
   insert into public.photo_deletions(bucket,path) select 'gift-photos',x from unnest(previous_photos) x where not(x=any(photos)) on conflict do nothing;
   if old.video_path is not null and old.video_path is distinct from new.video_path then
     insert into public.photo_deletions(bucket,path) values('gift-videos',old.video_path) on conflict do nothing;
   end if;
 end if;
 return new;
end; $$;

create or replace function private.link_photo_upload() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 delete from public.photo_uploads where path=any(array_prepend(new.photo_path,new.additional_photo_paths)) or path=new.video_path;
 return new;
end; $$;
create or replace function private.queue_photo_delete() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.photo_deletions(bucket,path) select 'gift-photos',x from unnest(array_prepend(old.photo_path,old.additional_photo_paths)) x on conflict do nothing;
 if old.video_path is not null then insert into public.photo_deletions(bucket,path) values('gift-videos',old.video_path) on conflict do nothing; end if;
 return old;
end; $$;
create or replace function private.queue_upload_delete() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not private.media_in_use(old.path,old.bucket) then
   insert into public.photo_deletions(bucket,path) values(old.bucket,old.path) on conflict do nothing;
 end if;
 -- Recover a process exit between copying a verified video and updating its lease.
 if old.bucket='gift-video-uploads' and not private.media_in_use(old.path,'gift-videos') then
   insert into public.photo_deletions(bucket,path) values('gift-videos',old.path) on conflict do nothing;
 end if;
 return old;
end; $$;
create or replace function public.queue_abandoned_photos() returns integer
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 with candidates as (
   select u.path from public.photo_uploads u where u.created_at<now()-interval '24 hours'
   and not private.media_in_use(u.path,u.bucket)
   order by u.created_at limit 50 for update skip locked
 ), removed as (
   delete from public.photo_uploads u using candidates c where u.path=c.path returning u.path
 ) select count(*) into n from removed;
 return n;
end; $$;

-- Photos retain the existing compressed WebP bucket and ownership policies.
-- Video uploads are private until server-side MP4 inspection succeeds.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('gift-video-uploads','gift-video-uploads',false,20971520,array['video/mp4']),
 ('gift-videos','gift-videos',true,20971520,array['video/mp4'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
-- No anon/authenticated object-write policies for these video buckets: only a
-- scoped signed upload token can write quarantine; only the server promotes it.
commit;
