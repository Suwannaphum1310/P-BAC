-- Emergency rollback to legacy website admin mode. Use the compatibility web build.
-- Preserve year data, student token access, GPA maintenance, RLS, and all assignments.
begin;
set local lock_timeout = '5s';
do $check$
begin
  if to_regprocedure('public.staff_portal_access()') is null or
     to_regprocedure('public.staff_set_assignment(uuid,text,text[])') is null or
     to_regclass('public.staff_assignments') is null or
     to_regprocedure('public.pbac_schedule_year_guard()') is null
    then raise exception 'Expected staff migration not installed'; end if;
  if not exists(select 1 from public.user_roles r join public.profiles p using(user_id)
    where r.role='admin' and p.status='active' and p.must_change_password=false
    and not exists(select 1 from public.user_roles x where x.user_id=r.user_id and x.id<>r.id))
    then raise exception 'No verified legacy administrator'; end if;
end $check$;

create schema pbac_staff_rollback;
revoke all on schema pbac_staff_rollback from public,anon,authenticated;
-- Move the new endpoints outside the web API. Missing RPC activates legacy mode.
alter function public.staff_portal_access() set schema pbac_staff_rollback;
alter function public.staff_set_assignment(uuid,text,text[]) set schema pbac_staff_rollback;
revoke all on function pbac_staff_rollback.staff_portal_access(),
  pbac_staff_rollback.staff_set_assignment(uuid,text,text[]) from public,anon,authenticated;
-- Deny delegated rights even to sessions that still have a cached menu.
create or replace function public.staff_can(duty text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.user_roles r join public.profiles p using(user_id)
    where r.user_id=auth.uid() and r.role='admin' and p.status='active'
      and p.must_change_password=false
      and not exists(select 1 from public.user_roles x where x.user_id=r.user_id and x.id<>r.id))
$$;
notify pgrst, 'reload schema';
commit;
