-- Emergency rollback only if 20270103 committed but 20270104 did not.
-- Stop writes, take a fresh backup and restore the previous web/Edge versions.
begin;
set local lock_timeout='4s';
set local statement_timeout='40s';
set local search_path=pg_catalog,public;
lock table public.teacher_account_events in access exclusive mode;
do $guard$
declare allowed boolean;
begin
  with expected(sig,fingerprint,anon_ok,staff_ok,service_ok) as (
  values
    ('guard_teacher_account_fields()','98e8d66df8ec6a6c6d74971d253df22a',true,true,true),
    ('handle_new_user()','11dee0a74656c34fbdf24687fdf0ff57',true,true,true),
    ('normal_student_change_password(uuid,text,text)','5006f5243eb0d987bb907bc23652976b',false,false,true),
    ('pbac_student_from_token(uuid)','c10344bd42adfd2f7ed4852d83ce6151',true,true,true),
    ('roster_check(text,jsonb)','1543109f558478e6b7ce0dfd7ac64289',false,true,true),
    ('staff_can(text)','1f800b6e86aeb21f97c9f3933b34df07',true,true,true),
    ('staff_portal_access()','df7fb1f7103c62404aac61ca59bcb5ca',false,true,true),
    ('student_change_password(uuid,text,text)','6447f6886ffd28bf7d8cd533524b96c6',true,true,true),
    ('personnel_teacher(uuid)','34f8d2dbb32bf51cc211cc186c44ed9a',false,false,true),
    ('guard_personnel_directory()','99611da4d5ca9a94c963120e0c32498c',false,false,true),
    ('personnel_directory()','82950112c488ab841d99d7461d3c13c6',false,true,true),
    ('teacher_account_history(integer)','54c1988f168792280bc5f3b96278e599',false,true,true),
    ('manage_teacher_account(uuid,text,uuid,uuid,jsonb)','dc74f6fa11ab0a555e7004ae2cce1d88',false,false,true),
    ('guard_pending_teacher_reset()','5c5c425b7e438bced5e8999e1a94eb6c',false,false,true),
    ('finish_teacher_reset(uuid,uuid,boolean)','5045888da92a3320a569a1a795e7c5d9',false,false,true)
), verified as (
  select e.sig, coalesce(
    md5(replace(pg_get_functiondef(p.oid),chr(13),''))=e.fingerprint
    and has_function_privilege('anon',p.oid,'execute')=e.anon_ok
    and has_function_privilege('authenticated',p.oid,'execute')=e.staff_ok
    and has_function_privilege('service_role',p.oid,'execute')=e.service_ok
    and pg_has_role('postgres',p.proowner,'usage'),false) ok
  from expected e left join pg_proc p on p.oid=to_regprocedure('public.'||e.sig)
)
  select (select bool_and(ok) from verified)
    and to_regclass('public.password_change_events') is null
    and to_regprocedure('public.my_password_changes(uuid)') is null
    and to_regprocedure('public.record_staff_password_change()') is null
    and not exists(select from pg_trigger where tgname='pbac_password_change')
    and not exists(select from public.teacher_account_events where outcome='pending')
    and (select count(*)=3 from pg_trigger where (tgname,tgrelid,tgfoid) in (
      ('protect_directory_account','public.teachers'::regclass,'public.guard_personnel_directory()'::regprocedure),
      ('prevent_assignment_during_reset','public.staff_assignments'::regclass,'public.guard_pending_teacher_reset()'::regprocedure),
      ('prevent_role_change_during_reset','public.user_roles'::regclass,'public.guard_pending_teacher_reset()'::regprocedure)))
    into allowed;
  if allowed is not true then raise exception 'Not a clean personnel-only installation or pending reset'; end if;
end $guard$;

drop trigger prevent_assignment_during_reset on public.staff_assignments;
drop trigger prevent_role_change_during_reset on public.user_roles;
drop trigger protect_directory_account on public.teachers;
drop function public.guard_pending_teacher_reset();
drop function public.guard_personnel_directory();
drop function public.finish_teacher_reset(uuid,uuid,boolean);
drop function public.manage_teacher_account(uuid,text,uuid,uuid,jsonb);
drop function public.teacher_account_history(integer);
drop function public.personnel_directory();
drop function public.personnel_teacher(uuid);

do $revert$
declare
  src text:=pg_get_functiondef('public.roster_check(text,jsonb)'::regprocedure);
  archive text:='pbac_account_archive_'||replace(gen_random_uuid()::text,'-','');
begin
  execute replace(src, $$when kind='teacher' then 'personnel'$$, $$when kind='teacher' then 'owner'$$);
  if md5(replace(pg_get_functiondef('public.roster_check(text,jsonb)'::regprocedure),chr(13),'')) <> 'c044d49376053f70b832a43b5934ba9c'
    or md5(replace(pg_get_functiondef('public.student_change_password(uuid,text,text)'::regprocedure),chr(13),'')) <> '6447f6886ffd28bf7d8cd533524b96c6'
    then raise exception 'Previous functions could not be restored exactly'; end if;

  execute format('create schema %I',archive);
  execute format('revoke all on schema %I from public,anon,authenticated,service_role',archive);
  execute format('alter table public.teacher_account_events set schema %I',archive);
  execute format('revoke all on all tables in schema %I from public,anon,authenticated,service_role',archive);
  perform set_config('pbac.rollback_archive',archive,true);
end $revert$;
select current_setting('pbac.rollback_archive') as private_archive;
commit;
