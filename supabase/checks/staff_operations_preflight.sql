-- 20270102. A single read-only SELECT for SQL Editor or db query --read-only.
-- Check the postgres installer even when the caller is a read-only reporting role.
-- This never switches roles or grants permissions. Require ready=true; install as postgres.
-- Also use this after rollback. Checks definitions (normalizing CRLF), argument names,
-- security settings, return types and caller grants against the tested recovery release.
-- No row data, passwords or session identifiers are returned.
with expected(sig, fingerprint, allow_anon, allow_staff) as (
  values
    ('admin_issue_student_session(uuid)','969e44481baa7161a9db7214bd026e7d',false,true),
    ('pbac_student_from_token(uuid)','f829c3bade9153c792fc5e6e23121926',true,true),
    ('student_change_password(uuid,text,text)','fdde830b1a6236df0b9344165cd4b8bb',true,true),
    ('student_update_profile(uuid,jsonb)','844fa046075cd85c41c72845e2b2fbd6',true,true),
    ('switch_schedule_term(integer,integer)','52a27a55f8f941e76b20ce3e6107bc20',false,true),
    ('academic_visible(text,uuid)','1cab3c93cd69fc79c5b0fcc8b11818b1',true,true),
    ('active_schedule_term()','d789ba9632e9342ca2fab4b5857a2245',true,true),
    ('edit_attendance(uuid,uuid,uuid,text)','4aff865d9fa88cf6cd7d301424357258',false,true),
    ('internal_admin_issue_student_session(uuid)','3d3e89efabb857e604b8f1167a906115',false,false),
    ('issue_student_recovery(text,text,uuid)','ff1879697b62fa6bc3aee97d93aaf565',false,true),
    ('pbac_hash_password(text)','3ad8ce8f4b654cc920122692f867b0f3',true,true),
    ('public_identifier_role(text)','0713829009a4e9e15e9c64ef960f03d3',true,true),
    ('redeem_student_recovery(text,text)','2a4024769a5a7f09d8f8759ac810983b',true,true),
    ('save_grade_changes(uuid,integer,integer,jsonb)','606a12fdf42b1d09b466e7d0f9401953',false,true),
    ('staff_can(text)','66d3295ed939ef39561ce018b5222df8',true,true),
    ('staff_portal_access()','1b1c353f540d3dc15227b3ecdf5f4a6b',false,true),
    ('staff_schedule()','389ba0b034752f166a122dc39a961592',false,true),
    ('student_login(text,text)','8d97c2111bf2de121ae43cf57045bfb0',true,true),
    ('student_logout(uuid)','ddc5ac3b4bb3f75ebefe31b0aeda210f',true,true),
    ('student_profile(uuid)','ac814cfaabfcdd797b18d98caeb77de9',true,true),
    ('student_results(uuid)','1a9810b19b5f3c26f965f6929f3ce6e6',true,true)
), funcs as (
  select e.sig,p.oid,p.proname,
    md5((replace(p.prosrc,chr(13),'') || '|' || coalesce(array_to_string(p.proargnames,','),'') || '|' ||
     p.prosecdef::text || '|' || p.provolatile::text || '|' || coalesce(array_to_string(p.proconfig,','),'') || '|' ||
     p.proretset::text || '|' || (select typname from pg_type where oid=p.prorettype)))=e.fingerprint
    and has_function_privilege('anon',p.oid,'EXECUTE')=e.allow_anon
    and has_function_privilege('authenticated',p.oid,'EXECUTE')=e.allow_staff
    and has_function_privilege('postgres',p.oid,'EXECUTE') as ok
  from expected e left join pg_proc p on p.oid=to_regprocedure('public.'||e.sig)
),
required(tbl,cols) as (
  values
    ('departments','id:uuid code:text name:text'),
    ('students','id:uuid student_id:text first_name:text last_name:text department_id:uuid year:int4 status:text email:text education_level:text gpa:numeric'),
    ('teachers','id:uuid employee_code:text user_id:uuid department_id:uuid name:text email:text status:text is_active:bool'),
    ('profiles','user_id:uuid full_name:text status:text must_change_password:bool'),
    ('student_sessions','student_db_id:uuid token:uuid expires_at:timestamptz revoked:bool'),
    ('student_credentials','student_db_id:uuid password_hash:text must_change_password:bool'),
    ('student_recovery','student_db_id:uuid token_hash:bytea'),
    ('user_roles','id:uuid user_id:uuid role:app_role'),
    ('staff_assignments','role_id:uuid level:text duties:_text'),
    ('subjects','id:uuid name:text'),('rooms','id:uuid name:text'),
    ('schedule_entries','id:uuid term_key:int4 department_id:uuid year:int4 day_of_week:text period_start:int4 period_span:int4 subject_id:uuid teacher_id:uuid room_id:uuid subject_name:text teacher_name:text room_name:text'),
    ('schedule_term','singleton:bool term:int4')
), missing as (
  select tbl||'.'||col as item from required
  cross join lateral regexp_split_to_table(cols,' ') as x(col)
  where not exists (
    select from pg_class c join pg_attribute a on a.attrelid=c.oid join pg_type t on t.oid=a.atttypid
    where c.oid=to_regclass('public.'||tbl) and c.relkind='r' and c.relrowsecurity
      and a.attnum>0 and not a.attisdropped and a.attname||':'||t.typname=col
  )
),
changed as (
  select * from funcs where proname in ('admin_issue_student_session','pbac_student_from_token','switch_schedule_term','student_update_profile','student_change_password')
), checks as (
  select
    not exists(select from missing) as schema_ok,
    not exists(select from funcs where ok is not true) as routines_ok,
    (select count(*)=5 from changed f join pg_proc p on p.oid=f.oid where pg_has_role('postgres',p.proowner,'USAGE'))
    and (select count(*)=5 from pg_proc where pronamespace='public'::regnamespace and proname in ('admin_issue_student_session','pbac_student_from_token','switch_schedule_term','student_update_profile','student_change_password'))
    and not exists(select from pg_depend d join changed f on f.oid=d.refobjid where d.refclassid='pg_proc'::regclass)
    and not exists(select from pg_depend d join changed f on f.oid=d.objid where d.classid='pg_proc'::regclass and d.deptype='e')
      as replaceable,
    not exists(select from pg_proc where pronamespace='public'::regnamespace and proname in
      ('normal_student_change_password','normal_student_update_profile','student_access_history',
       'roster_check','import_students','close_support_access','term_readiness','edit_term_draft'))
    and not exists(select from pg_class where relnamespace='public'::regnamespace and relname in
      ('student_access_log','student_access_log_pkey','student_access_recent','published_terms','published_terms_pkey'))
    and not exists(select from pg_type where typnamespace='public'::regnamespace and typname in ('student_access_log','published_terms'))
    and not exists(select from pg_attribute where attrelid=to_regclass('public.student_sessions')
                   and attname='support_access_id' and not attisdropped)
    and not exists(select from pg_trigger where tgrelid=to_regclass('public.student_sessions')
                   and tgname in ('support_end','support_deleted')) as names_free,
    has_schema_privilege('postgres','public','CREATE') and has_database_privilege('postgres',current_database(),'CREATE')
    and has_schema_privilege('postgres','auth','USAGE') and has_column_privilege('postgres','auth.users','email','SELECT')
    and has_function_privilege('postgres',to_regprocedure('auth.uid()'),'EXECUTE')
    and has_function_privilege('postgres',to_regprocedure('extensions.gen_random_bytes(integer)'),'EXECUTE')
    and (select count(*)=13 from required r join pg_class c on c.oid=to_regclass('public.'||r.tbl)
         where pg_has_role('postgres',c.relowner,'USAGE') and not c.relforcerowsecurity) as installer_ok,
    (select count(*)=4 from pg_index where indisvalid and indisunique and indisready and indexrelid in
      (to_regclass('public.teachers_employee_code_unique'),to_regclass('public.teachers_user_id_unique'),
       to_regclass('public.students_student_id_key'),to_regclass('public.student_credentials_pkey'))) as roster_keys,
    not exists(select from pg_class c cross join (values ('anon'),('authenticated')) x(who)
      where c.relnamespace='public'::regnamespace and c.relname in ('student_sessions','student_credentials','student_recovery')
        and has_table_privilege(who,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))
    and (select count(*)=2 from pg_trigger where tgname in ('invalidate_student_recovery_password','invalidate_student_recovery_profile')
         and tgenabled in ('O','A') and tgrelid in (to_regclass('public.students'),to_regclass('public.student_credentials')))
      as sessions_private,
    (select count(*)=3 from pg_constraint where conrelid=to_regclass('public.schedule_entries') and contype='x'
      and convalidated and (conname,md5(pg_get_constraintdef(oid))) in
        (('slot_class','b9a6d0822dc6342a5050a37fc4cc65e8'),('slot_teacher','91806cf808edf4f8b93c6656ac6b2a55'),
         ('slot_room','2c9567115d033f81664dce77d208c765')))
    and (select count(*)=2 from pg_trigger where tgrelid=to_regclass('public.schedule_entries')
      and tgname in ('protect_schedule','pbac_schedule_year_guard') and tgenabled in ('O','A')) as overlap_guards,
    exists(select from pg_policy where polrelid=to_regclass('public.schedule_entries') and polname='current_schedule_only'
      and not polpermissive and polcmd='*' and polroles @> array['authenticated'::regrole::oid,'anon'::regrole::oid]
      and pg_get_expr(polqual,polrelid) like '%term_key = %active_schedule_term()%'
      and pg_get_expr(polwithcheck,polrelid)=pg_get_expr(polqual,polrelid))
    and not has_table_privilege('authenticated',to_regclass('public.schedule_term'),'INSERT,UPDATE,DELETE,TRUNCATE')
    and not has_table_privilege('anon',to_regclass('public.schedule_term'),'INSERT,UPDATE,DELETE,TRUNCATE')
    and (select count(*)=1 and bool_and(singleton and (term=0 or (term between 25001 and 29993 and term%10 between 1 and 3)))
         from public.schedule_term) as term_isolation
)
select (schema_ok and routines_ok and replaceable and names_free and installer_ok and roster_keys
       and sessions_private and overlap_guards and term_isolation) is true as ready, checks.*,
       'postgres' as installer, current_user='postgres' as caller_is_installer,
       current_setting('transaction_read_only') as read_only,
       (select string_agg(item,', ' order by item) from missing) as check_columns,
       (select string_agg(sig,', ' order by sig) from funcs where ok is not true) as check_routines
from checks;
