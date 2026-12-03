-- Remove retired experiment data only. Core application records are preserved.
begin;
drop function if exists public.assign_experiment(uuid,text,text);
drop function if exists public.record_experiment_event(uuid,text,text,uuid);
drop function if exists public.experiment_summary(text);
drop table if exists public.experiment_events;
drop table if exists public.experiment_exposures;
drop table if exists public.experiment_assignments;
commit;
