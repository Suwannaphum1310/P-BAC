-- One read-only statement. Require ready=true before 20270103 then 20270104.
-- Run as a database administrator. Only aggregate counts and schema names are returned.
with expected(sig,fingerprint,anon_ok,staff_ok,service_ok) as (
  values
    ('guard_teacher_account_fields()','98e8d66df8ec6a6c6d74971d253df22a',true,true,true),
    ('handle_new_user()','11dee0a74656c34fbdf24687fdf0ff57',true,true,true),
    ('normal_student_change_password(uuid,text,text)','5006f5243eb0d987bb907bc23652976b',false,false,true),
    ('pbac_student_from_token(uuid)','c10344bd42adfd2f7ed4852d83ce6151',true,true,true),
    ('roster_check(text,jsonb)','c044d49376053f70b832a43b5934ba9c',false,true,true),
    ('staff_can(text)','1f800b6e86aeb21f97c9f3933b34df07',true,true,true),
    ('staff_portal_access()','df7fb1f7103c62404aac61ca59bcb5ca',false,true,true),
    ('student_change_password(uuid,text,text)','6447f6886ffd28bf7d8cd533524b96c6',true,true,true)
), verified as (
  select e.sig, coalesce(
    md5(replace(pg_get_functiondef(p.oid),chr(13),''))=e.fingerprint
    and has_function_privilege('anon',p.oid,'execute')=e.anon_ok
    and has_function_privilege('authenticated',p.oid,'execute')=e.staff_ok
    and has_function_privilege('service_role',p.oid,'execute')=e.service_ok
    and pg_has_role('postgres',p.proowner,'usage'),false) ok
  from expected e left join pg_proc p on p.oid=to_regprocedure('public.'||e.sig)
), required(rel,cols) as (
  values
    ('auth.users','id email created_at last_sign_in_at encrypted_password'),
    ('public.teachers','id user_id name employee_code email phone position department_id status is_active'),
    ('public.profiles','user_id full_name email position phone status must_change_password'),
    ('public.students','id email'),
    ('public.student_sessions','token student_db_id support_access_id'),
    ('public.staff_assignments','role_id level duties'),
    ('public.user_roles','id user_id role')
), checks as (
  select
    (select bool_and(ok) from verified) functions_ok,
    not exists(select from required r, unnest(string_to_array(cols,' ')) col
      where not exists(select from pg_attribute a where a.attrelid=to_regclass(r.rel)
        and a.attname=col and not a.attisdropped)) columns_ok,
    not exists(select from required r join pg_class c on c.oid=to_regclass(r.rel)
      where r.rel like 'public.%' and not c.relrowsecurity)
    and exists(select from pg_constraint where conrelid='public.staff_assignments'::regclass
      and conname='staff_assignments_check' and convalidated
      and pg_get_constraintdef(oid) like '%personnel%' and pg_get_constraintdef(oid) like '%admin%') protections_ok,
    has_schema_privilege('postgres','public','create')
    and has_database_privilege('postgres',current_database(),'create')
    and has_schema_privilege('postgres','auth','usage')
    and has_table_privilege('postgres','auth.users','select')
    and (select bool_and(has_table_privilege('postgres',rel,'trigger')) from
      unnest(array['public.user_roles','public.teachers','public.staff_assignments','auth.users']) rel) installer_ok,
    exists(select from pg_trigger where tgrelid='auth.users'::regclass and tgname='on_auth_user_created'
      and tgfoid=to_regprocedure('public.handle_new_user()') and tgtype=5 and tgenabled in ('O','A'))
    and exists(select from pg_trigger where tgrelid='public.teachers'::regclass
      and tgfoid=to_regprocedure('public.guard_teacher_account_fields()') and tgtype=23 and tgenabled in ('O','A')) hooks_ok,
    not exists(select from unnest(array['teacher_account_events','teacher_account_events_pkey','teacher_events_recent',
      'one_pending_teacher_reset','password_change_events','password_change_recent']) n where to_regclass('public.'||n) is not null)
    and not exists(select from pg_proc where pronamespace='public'::regnamespace and proname in
      ('personnel_teacher','guard_personnel_directory','personnel_directory','teacher_account_history',
       'manage_teacher_account','guard_pending_teacher_reset','finish_teacher_reset','record_staff_password_change','my_password_changes'))
    and not exists(select from pg_trigger where tgname in ('protect_directory_account','prevent_role_change_during_reset',
      'prevent_assignment_during_reset','pbac_password_change')) names_free,
    (select count(*) from (select user_id from public.user_roles group by user_id having count(*)>1) u) multiple_roles,
    (select count(*) from (select user_id from public.teachers where user_id is not null group by user_id having count(*)>1) t) duplicate_links,
    (select count(*) from public.teachers t left join public.profiles p on p.user_id=t.user_id
      where t.user_id is not null and p.user_id is null) missing_profiles,
    (select count(*) from public.teachers where user_id is null) unlinked_directory,
    (select count(*) from public.staff_assignments where 'personnel'=any(duties)) existing_personnel,
    exists(select from public.user_roles r join public.profiles p using(user_id)
      where role='admin' and p.status='active' and not p.must_change_password) active_owner
)
select (functions_ok and columns_ok and protections_ok and installer_ok and hooks_ok and names_free
  and multiple_roles=0 and duplicate_links=0 and missing_profiles=0 and active_owner) is true ready,
  checks.*, (select string_agg(sig,', ') from verified where not ok) mismatched_functions
from checks;
