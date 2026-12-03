-- Paris: public reads, authenticated ownership, privileged operations in service-only RPCs.
create schema if not exists private;
revoke all on schema private from public;
create type public.contribution_type as enum ('gifted', 'found', 'made');
create type public.moderation_status as enum ('published', 'draft', 'hidden');
create type public.price_context as enum ('paid', 'seen', 'maker');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Gift explorer' check (char_length(display_name) between 2 and 60),
  avatar_path text,
  created_at timestamptz not null default now()
);
create table public.admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_members where user_id = (select auth.uid()));
$$;
revoke all on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  submission_key uuid not null,
  contribution_type public.contribution_type not null,
  title text not null check (char_length(title) between 3 and 100),
  description text not null check (char_length(description) between 20 and 1500),
  original_language text not null default 'en' check (original_language in ('en','hi','ta')),
  price_paise integer check (price_paise between 0 and 100000000),
  price_context public.price_context not null,
  price_recorded_at date not null default current_date,
  source_name text not null check (char_length(source_name) between 2 and 80),
  source_url text not null check (char_length(source_url) <= 2048 and source_url ~ '^https?://[^[:space:]]+$'),
  photo_path text not null unique check (photo_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'),
  recipient text check (recipient in ('friend','colleague','partner','sibling','parent','child')),
  occasion text check (occasion in ('secret-santa','birthday','just-because','housewarming','anniversary')),
  interests text[] not null check (cardinality(interests) between 1 and 5 and interests <@ array['art','books','coffee','cooking','design','games','gardening','music','pets','travel','wellness','tech']::text[]),
  reaction text check (char_length(reaction) <= 500),
  commercial_disclosure text check (char_length(commercial_disclosure) between 3 and 300),
  moderation_status public.moderation_status not null default 'published',
  curated_rank integer not null default 1000,
  content_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(author_id, submission_key),
  check ((contribution_type = 'gifted' and price_context = 'paid') or (contribution_type = 'found' and price_context = 'seen') or (contribution_type = 'made' and price_context = 'maker')),
  check (contribution_type = 'gifted' or reaction is null),
  search_document tsvector generated always as (
    to_tsvector('simple', title || ' ' || description || ' ' || source_name || ' ' || coalesce(recipient,'') || ' ' || coalesce(occasion,''))
    || array_to_tsvector(interests)
  ) stored
);
create index gifts_feed_idx on public.gifts (curated_rank, created_at desc, id) where moderation_status = 'published';
create index gifts_author_idx on public.gifts (author_id, created_at desc);
create index gifts_search_idx on public.gifts using gin(search_document);
create index gifts_interests_idx on public.gifts using gin(interests) where moderation_status = 'published';
create index gifts_price_idx on public.gifts(price_paise) where moderation_status = 'published';
create index gifts_recipient_occasion_idx on public.gifts(recipient, occasion) where moderation_status = 'published';
create index gifts_occasion_idx on public.gifts(occasion) where moderation_status = 'published';

create table public.saved_gifts (
  user_id uuid not null references auth.users(id) on delete cascade,
  gift_id uuid not null references public.gifts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, gift_id)
);
create index saved_gifts_gift_idx on public.saved_gifts(gift_id);
create table public.gift_translations (
  gift_id uuid not null references public.gifts(id) on delete cascade,
  language text not null check(language in ('en','hi','ta')),
  translated_title text not null check(char_length(translated_title) <= 1000),
  translated_description text not null check(char_length(translated_description) <= 6000),
  translated_reaction text check(char_length(translated_reaction) <= 2000),
  source_content_version integer not null,
  created_at timestamptz not null default now(),
  primary key(gift_id, language, source_content_version)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('unavailable','inappropriate','undisclosed-promotion','other')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique(gift_id, reporter_id, reason)
);
create index reports_open_idx on public.reports(created_at) where resolved_at is null;
create index reports_reporter_idx on public.reports(reporter_id);

create table public.experiment_assignments (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null,
  experiment_key text not null,
  variant text not null check(variant in ('browse_feed','guided_finder')),
  created_at timestamptz not null default now(),
  unique(visitor_id, experiment_key)
);
create table public.experiment_exposures (
  id uuid primary key references public.experiment_assignments(id) on delete cascade,
  visitor_id uuid not null,
  experiment_key text not null,
  variant text not null check(variant in ('browse_feed','guided_finder')),
  created_at timestamptz not null default now(),
  unique(visitor_id, experiment_key)
);
create table public.experiment_events (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null,
  experiment_key text not null,
  variant text not null check(variant in ('browse_feed','guided_finder')),
  event_name text not null check(event_name in ('detail_opened','gift_saved','seller_clicked')),
  gift_id uuid references public.gifts(id) on delete set null,
  exposure_id uuid not null references public.experiment_exposures(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(exposure_id, event_name, gift_id)
);
create index experiment_events_gift_idx on public.experiment_events(gift_id);

-- Leases exist before the upload: a worker can recover even after the web process exits.
create table public.photo_uploads (
  path text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index photo_uploads_user_idx on public.photo_uploads(user_id);
create index photo_uploads_created_idx on public.photo_uploads(created_at);
create table public.photo_deletions (
  path text primary key,
  created_at timestamptz not null default now()
);
create table public.rate_limits (
  key text primary key,
  count integer not null,
  expires_at timestamptz not null
);
create index rate_limits_expiry_idx on public.rate_limits(expires_at);
create table public.translation_leases (
  gift_id uuid not null references public.gifts(id) on delete cascade,
  language text not null,
  version integer not null,
  expires_at timestamptz not null,
  primary key(gift_id, language, version)
);
create table public.operational_incidents (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique,
  environment text not null check(environment in ('test','production')),
  failure_code text not null check(failure_code in ('quota','timeout','provider','invalid-response','test')),
  language text not null check(language in ('en','hi','ta')),
  occurrences integer not null default 1,
  attempts integer not null default 0,
  delivery_status text not null default 'pending' check(delivery_status in ('pending','accepted','unconfigured','failed')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  next_attempt_at timestamptz not null default now()
);
create index incidents_pending_idx on public.operational_incidents(next_attempt_at) where delivery_status in ('pending','failed');
create table public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_id uuid,
  created_at timestamptz not null default now()
);
create index admin_audit_actor_idx on public.admin_audit(actor_id);

create function public.consume_rate_limit(p_key text, p_limit integer, p_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into public.rate_limits as r(key,count,expires_at) values(p_key,1,now()+make_interval(secs=>p_seconds))
  on conflict(key) do update set count=case when r.expires_at<=now() then 1 else r.count+1 end,
    expires_at=case when r.expires_at<=now() then now()+make_interval(secs=>p_seconds) else r.expires_at end
  returning count into n;
  return n<=p_limit;
end; $$;

create function private.protect_gift() returns trigger language plpgsql security definer set search_path = '' as $$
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
      delete from public.gift_translations where gift_id=old.id;
    end if;
    if new.photo_path<>old.photo_path then
      perform 1 from public.photo_uploads where path=new.photo_path and user_id=new.author_id for update;
      if split_part(new.photo_path,'/',1) <> new.author_id::text or not found then raise exception 'Photo does not belong to this account'; end if;
      insert into public.photo_deletions(path) values(old.photo_path) on conflict do nothing;
    end if;
  end if;
  return new;
end; $$;
create trigger protect_gift before insert or update on public.gifts for each row execute function private.protect_gift();
create function private.queue_photo_delete() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.photo_deletions(path) values(old.photo_path) on conflict do nothing;
  return old;
end; $$;
create trigger gift_photo_delete after delete on public.gifts for each row execute function private.queue_photo_delete();
create function private.link_photo_upload() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.photo_uploads where path=new.photo_path; return new; end; $$;
create trigger link_photo_upload after insert or update on public.gifts for each row execute function private.link_photo_upload();
create function private.queue_upload_delete() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if not exists(select 1 from public.gifts where photo_path=old.path) then
   insert into public.photo_deletions(path) values(old.path) on conflict do nothing;
 end if;
 return old;
end; $$;
create trigger upload_photo_delete after delete on public.photo_uploads for each row execute function private.queue_upload_delete();
create function private.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles(id) values(new.id) on conflict do nothing; return new; end; $$;
create trigger paris_profile after insert on auth.users for each row execute function private.create_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;
create function private.limit_report() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and new.reporter_id<>(select auth.uid()) then raise exception 'row-level security: reporter does not match session'; end if;
  if not public.consume_rate_limit('report:'||new.reporter_id,10,3600) then raise exception 'Report limit reached'; end if;
  return new;
end; $$;
create trigger report_rate before insert on public.reports for each row execute function private.limit_report();

-- Atomic assignment, attribution, leases and incident deduplication across instances.
create function public.assign_experiment(p_visitor uuid,p_key text,p_variant text)
returns setof public.experiment_assignments language sql security definer set search_path = '' as $$
  insert into public.experiment_assignments as a(visitor_id,experiment_key,variant) values(p_visitor,p_key,p_variant)
  on conflict(visitor_id,experiment_key) do update set visitor_id=a.visitor_id returning a.*;
$$;
create function public.record_experiment_event(p_visitor uuid,p_key text,p_event text,p_gift uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.experiment_events(visitor_id,experiment_key,variant,event_name,gift_id,exposure_id)
  select e.visitor_id,e.experiment_key,e.variant,p_event,g.id,e.id from public.experiment_exposures e
  join public.gifts g on g.id=p_gift and g.moderation_status='published'
  where e.visitor_id=p_visitor and e.experiment_key=p_key on conflict do nothing;
$$;
create function public.claim_translation(p_gift uuid,p_language text,p_version integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare claimed boolean;
begin
 insert into public.translation_leases as l(gift_id,language,version,expires_at) values(p_gift,p_language,p_version,now()+interval '45 seconds')
 on conflict(gift_id,language,version) do update set expires_at=excluded.expires_at where l.expires_at<now()
 returning true into claimed;
 return coalesce(claimed,false);
end; $$;
create function public.queue_incident(p_fingerprint text,p_environment text,p_code text,p_language text)
returns setof public.operational_incidents language sql security definer set search_path = '' as $$
 insert into public.operational_incidents as i(fingerprint,environment,failure_code,language) values(p_fingerprint,p_environment,p_code,p_language)
 on conflict(fingerprint) do update set occurrences=i.occurrences+1,last_seen_at=now(),
 delivery_status=case when i.delivery_status='accepted' and i.occurrences+1 in (3,10) and i.attempts<4 then 'pending' else i.delivery_status end,
 next_attempt_at=case when i.delivery_status='accepted' and i.occurrences+1 in (3,10) and i.attempts<4 then now() else i.next_attempt_at end
 returning i.*;
$$;
create function public.experiment_summary(p_key text) returns table(variant text,exposed_visitors bigint,detail_visitors bigint,saved_visitors bigint,seller_visitors bigint)
language sql security definer set search_path = '' as $$
 select e.variant,count(distinct e.visitor_id),count(distinct v.visitor_id) filter(where v.event_name='detail_opened'),
 count(distinct v.visitor_id) filter(where v.event_name='gift_saved'),count(distinct v.visitor_id) filter(where v.event_name='seller_clicked')
 from public.experiment_exposures e left join public.experiment_events v on v.exposure_id=e.id where e.experiment_key=p_key group by e.variant;
$$;
create function public.moderate_gift(p_gift uuid,p_status public.moderation_status) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if not private.is_admin() then raise exception 'Forbidden'; end if;
 update public.gifts set moderation_status=p_status where id=p_gift;
 if not found then raise exception 'Gift not found'; end if;
 insert into public.admin_audit(actor_id,action,target_id) values(auth.uid(),'gift.'||p_status,p_gift);
end; $$;
create function public.resolve_report(p_report uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
 if not private.is_admin() then raise exception 'Forbidden'; end if;
 update public.reports set resolved_at=now() where id=p_report and resolved_at is null;
 if found then insert into public.admin_audit(actor_id,action,target_id) values(auth.uid(),'report.resolved',p_report); end if;
end; $$;
-- Claim expired upload leases under a row lock. A concurrent publisher either owns
-- the lease first, or safely fails before it can create a gift with a deleted photo.
create function public.queue_abandoned_photos() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
 with candidates as (
   select u.path from public.photo_uploads u where u.created_at < now()-interval '24 hours'
   and not exists(select 1 from public.gifts g where g.photo_path=u.path)
   order by u.created_at limit 50 for update skip locked
 ), removed as (
   delete from public.photo_uploads u using candidates c where u.path=c.path returning u.path
 ) insert into public.photo_deletions(path) select r.path from removed r on conflict do nothing;
 get diagnostics n = row_count;
 return n;
end; $$;

alter table public.profiles enable row level security;
alter table public.admin_members enable row level security;
alter table public.gifts enable row level security;
alter table public.saved_gifts enable row level security;
alter table public.gift_translations enable row level security;
alter table public.reports enable row level security;
create policy profiles_read on public.profiles for select using(true);
create policy profiles_update on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy admin_self on public.admin_members for select to authenticated using(user_id=(select auth.uid()));
create policy gift_public on public.gifts for select using(moderation_status='published');
create policy gift_owner on public.gifts for select to authenticated using(author_id=(select auth.uid()) or (select private.is_admin()));
create policy gift_insert on public.gifts for insert to authenticated with check(author_id=(select auth.uid()) and moderation_status='published');
create policy gift_update on public.gifts for update to authenticated using(author_id=(select auth.uid())) with check(author_id=(select auth.uid()));
create policy gift_delete on public.gifts for delete to authenticated using(author_id=(select auth.uid()));
create policy saves_read on public.saved_gifts for select to authenticated using(user_id=(select auth.uid()));
create policy saves_insert on public.saved_gifts for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.gifts where id=gift_id and moderation_status='published'));
create policy saves_delete on public.saved_gifts for delete to authenticated using(user_id=(select auth.uid()));
create policy translations_read on public.gift_translations for select using(exists(select 1 from public.gifts g where g.id=gift_id and g.content_version=source_content_version));
create policy reports_insert on public.reports for insert to authenticated with check(reporter_id=(select auth.uid()) and exists(select 1 from public.gifts where id=gift_id and moderation_status='published'));
create policy reports_read on public.reports for select to authenticated using(reporter_id=(select auth.uid()) or (select private.is_admin()));

-- Explicit grants matter: RLS does not protect a privileged column on an owned row.
revoke all on public.profiles,public.admin_members,public.gifts,public.saved_gifts,public.gift_translations,public.reports,public.experiment_assignments,public.experiment_exposures,public.experiment_events,public.photo_uploads,public.photo_deletions,public.rate_limits,public.translation_leases,public.operational_incidents,public.admin_audit from anon, authenticated;
grant select on public.profiles,public.gifts,public.gift_translations to anon,authenticated;
grant update(display_name) on public.profiles to authenticated;
grant select on public.admin_members,public.saved_gifts,public.reports to authenticated;
grant insert(author_id,submission_key,contribution_type,title,description,original_language,price_paise,price_context,price_recorded_at,source_name,source_url,photo_path,recipient,occasion,interests,reaction,commercial_disclosure) on public.gifts to authenticated;
grant update(contribution_type,title,description,original_language,price_paise,price_context,price_recorded_at,source_name,source_url,photo_path,recipient,occasion,interests,reaction,commercial_disclosure) on public.gifts to authenticated;
grant delete on public.gifts to authenticated;
grant insert(user_id,gift_id),delete on public.saved_gifts to authenticated;
grant insert(gift_id,reporter_id,reason) on public.reports to authenticated;
grant all on public.profiles,public.admin_members,public.gifts,public.saved_gifts,public.gift_translations,public.reports,public.experiment_assignments,public.experiment_exposures,public.experiment_events,public.photo_uploads,public.photo_deletions,public.rate_limits,public.translation_leases,public.operational_incidents,public.admin_audit to service_role;
revoke execute on function public.consume_rate_limit(text,integer,integer),public.assign_experiment(uuid,text,text),public.record_experiment_event(uuid,text,text,uuid),public.claim_translation(uuid,text,integer),public.queue_incident(text,text,text,text),public.experiment_summary(text),public.moderate_gift(uuid,public.moderation_status),public.resolve_report(uuid),public.queue_abandoned_photos() from public,anon,authenticated;
grant execute on function public.consume_rate_limit(text,integer,integer),public.assign_experiment(uuid,text,text),public.record_experiment_event(uuid,text,text,uuid),public.claim_translation(uuid,text,integer),public.queue_incident(text,text,text,text),public.experiment_summary(text) to service_role;
grant execute on function public.moderate_gift(uuid,public.moderation_status) to authenticated;
grant execute on function public.queue_abandoned_photos() to service_role;
grant execute on function public.resolve_report(uuid) to authenticated;

do $$ declare t text; begin
 foreach t in array array['experiment_assignments','experiment_exposures','experiment_events','photo_uploads','photo_deletions','rate_limits','translation_leases','operational_incidents','admin_audit'] loop
 execute format('alter table public.%I enable row level security',t);
 end loop;
end; $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('gift-photos','gift-photos',true,307200,array['image/webp']) on conflict(id) do update set public=true,file_size_limit=307200,allowed_mime_types=array['image/webp'];
create policy photo_owner_insert on storage.objects for insert to authenticated with check(bucket_id='gift-photos' and (storage.foldername(name))[1]=(select auth.uid())::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');
create policy photo_owner_delete on storage.objects for delete to authenticated using(bucket_id='gift-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy photo_owner_read on storage.objects for select to authenticated using(bucket_id='gift-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
