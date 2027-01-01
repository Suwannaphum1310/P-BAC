-- Postflight and rollback check for the combined release. Read only.
-- installed must be true. For rollback also require rollback_ready.
with expected(sig,fingerprint,anon_ok,staff_ok,service_ok) as (
  values
    ('guard_teacher_account_fields()','98e8d66df8ec6a6c6d74971d253df22a',true,true,true),
    ('handle_new_user()','11dee0a74656c34fbdf24687fdf0ff57',true,true,true),
    ('normal_student_change_password(uuid,text,text)','5006f5243eb0d987bb907bc23652976b',false,false,true),
    ('pbac_student_from_token(uuid)','c10344bd42adfd2f7ed4852d83ce6151',true,true,true),
    ('roster_check(text,jsonb)','1543109f558478e6b7ce0dfd7ac64289',false,true,true),
    ('staff_can(text)','1f800b6e86aeb21f97c9f3933b34df07',true,true,true),
    ('staff_portal_access()','df7fb1f7103c62404aac61ca59bcb5ca',false,true,true),
    ('student_change_password(uuid,text,text)','0537e5165a40b77adca9e22750702bc6',true,true,true),
    ('personnel_teacher(uuid)','34f8d2dbb32bf51cc211cc186c44ed9a',false,false,true),
    ('guard_personnel_directory()','99611da4d5ca9a94c963120e0c32498c',false,false,true),
    ('personnel_directory()','82950112c488ab841d99d7461d3c13c6',false,true,true),
    ('teacher_account_history(integer)','54c1988f168792280bc5f3b96278e599',false,true,true),
    ('manage_teacher_account(uuid,text,uuid,uuid,jsonb)','dc74f6fa11ab0a555e7004ae2cce1d88',false,false,true),
    ('guard_pending_teacher_reset()','5c5c425b7e438bced5e8999e1a94eb6c',false,false,true),
    ('finish_teacher_reset(uuid,uuid,boolean)','5045888da92a3320a569a1a795e7c5d9',false,false,true),
    ('record_staff_password_change()','89f859e90403ad0cdfd529237d9de28a',false,false,false),
    ('my_password_changes(uuid)','74166730fbebf8f41e621bff4bc3d78b',true,true,true)
), verified as (
  select e.sig, coalesce(
    md5(replace(pg_get_functiondef(p.oid),chr(13),''))=e.fingerprint
    and has_function_privilege('anon',p.oid,'execute')=e.anon_ok
    and has_function_privilege('authenticated',p.oid,'execute')=e.staff_ok
    and has_function_privilege('service_role',p.oid,'execute')=e.service_ok
    and pg_has_role('postgres',p.proowner,'usage'),false) ok
  from expected e left join pg_proc p on p.oid=to_regprocedure('public.'||e.sig)
), hooks(rel,name,fn,kind) as (
  values ('public.teachers','protect_directory_account','guard_personnel_directory()',19),
    ('public.user_roles','prevent_role_change_during_reset','guard_pending_teacher_reset()',31),
    ('public.staff_assignments','prevent_assignment_during_reset','guard_pending_teacher_reset()',23),
    ('auth.users','pbac_password_change','record_staff_password_change()',17)
), checks as (
  select (select bool_and(ok) from verified) functions_ok,
    not exists(select from hooks h where not exists(select from pg_trigger t where
      t.tgrelid=to_regclass(h.rel) and t.tgname=h.name and t.tgtype=h.kind and t.tgenabled in ('O','A')
      and t.tgfoid=to_regprocedure('public.'||h.fn))) hooks_ok,
    (select count(*)=2 and bool_and(c.relrowsecurity and pg_has_role('postgres',c.relowner,'usage')
      and not exists(select from unnest(array['anon','authenticated','service_role']) r
        where has_table_privilege(r,c.oid,'select,insert,update,delete,truncate')))
     from pg_class c where c.oid in ('public.teacher_account_events'::regclass,'public.password_change_events'::regclass)) private_ok,
    exists(select from pg_index where indexrelid=to_regclass('public.one_pending_teacher_reset')
      and indrelid='public.teacher_account_events'::regclass and indisvalid and indisunique and indpred is not null) reset_guard_ok,
    (select count(*) from public.teacher_account_events where outcome='pending') pending_resets,
    has_database_privilege('postgres',current_database(),'create') can_archive
), result as (
  select (functions_ok and hooks_ok and private_ok and reset_guard_ok) is true installed,checks.* from checks
)
select installed and pending_resets=0 and can_archive as rollback_ready,result.* from result;
