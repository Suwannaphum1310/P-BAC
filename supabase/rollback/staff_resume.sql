-- Only after staff_to_legacy.sql. Restore the same assignments, never re-run the migration.
begin;
set local lock_timeout = '5s';
do $check$
begin
  if not exists(select 1 from public.user_roles r join public.profiles p using(user_id)
    where r.role='admin' and p.status='active' and p.must_change_password=false
    and not exists(select 1 from public.user_roles x where x.user_id=r.user_id and x.id<>r.id))
    then raise exception 'No verified website administrator'; end if;
end $check$;
alter function pbac_staff_rollback.staff_portal_access() set schema public;
alter function pbac_staff_rollback.staff_set_assignment(uuid,text,text[]) set schema public;
grant execute on function public.staff_portal_access(),public.staff_set_assignment(uuid,text,text[]) to authenticated;
create or replace function public.staff_can(duty text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(a->>'level' = 'super_admin' or (a->>'role' = 'teacher' and
    (duty = 'teaching' or (a->'duties') ? duty)), false)
  from (select public.staff_portal_access() as a) s
$$;
drop schema pbac_staff_rollback restrict;
notify pgrst, 'reload schema';
commit;
