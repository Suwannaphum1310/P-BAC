-- Run only on the installed release, with writers stopped. Save archive_schema and counts.
-- Check postgres permissions from a reporting connection. Rollback repeats the
-- checks for the actual executor under locks. Run the rollback as postgres.
select r.*, 'pbac_ops_history_'||'public.student_access_log'::regclass::oid::text as archive_schema,
  (select count(*) from public.student_access_log) as events_to_keep,
  (select count(*) from public.student_sessions where support_access_id is not null and not revoked) as sessions_to_revoke,
  (select count(*) from public.published_terms) as terms_to_keep,
  (select count(*) from public.schedule_entries e where not exists
    (select from public.published_terms p where p.term=e.term_key)) as lessons_to_archive
from (
with expected(sig, fingerprint, allow_anon, allow_staff) as (
  values
    ('admin_issue_student_session(uuid,text)','29e2d2a7fcaae9ea00d2bb7d9a1374d7',false,true),
    ('close_support_access()','679dc8721f31cb30036acdef0b2a43ab',false,false),
    ('edit_term_draft(integer,jsonb,uuid)','eaa14090dbd7c49efb1467c0b5141833',false,true),
    ('import_students(jsonb)','6f52c9ebe5a959d478f057b0033215aa',false,true),
    ('normal_student_change_password(uuid,text,text)','fdde830b1a6236df0b9344165cd4b8bb',false,false),
    ('normal_student_update_profile(uuid,jsonb)','844fa046075cd85c41c72845e2b2fbd6',false,false),
    ('pbac_student_from_token(uuid)','a438bc1c4915c970fdfbb375ee08a10d',true,true),
    ('roster_check(text,jsonb)','e114cf70010cb7c0eefeff66e31c601a',false,true),
    ('student_access_history(uuid,integer)','4892450e70c731cecfad5b22fd9225f0',false,true),
    ('student_change_password(uuid,text,text)','8456f1017135aefebd0d8693dd00077a',true,true),
    ('student_update_profile(uuid,jsonb)','5574e65ab066c03a6ed1a4a5abdc4af0',true,true),
    ('switch_schedule_term(integer,integer,text)','d0484a897dba51a689ca19386bb8d286',false,true),
    ('term_readiness(integer)','9f06fea83dbb08a7cdc2f08abfc7cb3c',false,true)
), funcs as (
  select e.sig,p.oid,p.proname,
    md5((replace(p.prosrc,chr(13),'') || '|' || coalesce(array_to_string(p.proargnames,','),'') || '|' ||
     p.prosecdef::text || '|' || p.provolatile::text || '|' || coalesce(array_to_string(p.proconfig,','),'') || '|' ||
     p.proretset::text || '|' || (select typname from pg_type where oid=p.prorettype)))=e.fingerprint
    and has_function_privilege('anon',p.oid,'EXECUTE')=e.allow_anon
    and has_function_privilege('authenticated',p.oid,'EXECUTE')=e.allow_staff
    and has_function_privilege('postgres',p.oid,'EXECUTE')
    and pg_has_role('postgres',p.proowner,'USAGE') as ok
  from expected e left join pg_proc p on p.oid=to_regprocedure('public.'||e.sig)
),
support_hooks as (
  select t.* from pg_trigger t
  where t.tgrelid='public.student_sessions'::regclass and not t.tgisinternal
    and t.tgenabled in ('O','A') and t.tgfoid=to_regprocedure('public.close_support_access()')
    and (t.tgname,t.tgtype) in (('support_end',17),('support_deleted',9))
), support_col as (
  select a.attnum from pg_attribute a where a.attrelid='public.student_sessions'::regclass
    and a.attname='support_access_id' and not a.attisdropped and a.atttypid='uuid'::regtype
), checks as (
  select not exists(select from funcs where ok is not true)
    and to_regprocedure('public.admin_issue_student_session(uuid)') is null
    and to_regprocedure('public.switch_schedule_term(integer,integer)') is null
    and (select count(*)=13 from pg_proc where pronamespace='public'::regnamespace and proname in
      ('admin_issue_student_session','pbac_student_from_token','switch_schedule_term','student_update_profile','student_change_password','normal_student_change_password','normal_student_update_profile','roster_check','import_students','close_support_access','student_access_history','edit_term_draft','term_readiness')) as functions_ok,
    (select count(*)=2 from support_hooks) and exists(
      select from pg_constraint c join support_col a on c.conkey=array[a.attnum]
      where c.conrelid='public.student_sessions'::regclass and c.contype='f' and c.convalidated
        and c.confrelid='public.student_access_log'::regclass
        and c.conname='student_sessions_support_access_id_fkey') as hooks_ok,
    (select count(*)=2 from pg_class c where c.oid in
        ('public.student_access_log'::regclass,'public.published_terms'::regclass)
      and c.relkind='r' and c.relrowsecurity and pg_has_role('postgres',c.relowner,'USAGE')
      and not has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      and not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')) as private_ok,
    (select count(*)=1 from public.schedule_term s join public.published_terms p on p.term=s.term)
    and exists(select from public.published_terms where opened_by is null)
    and exists(select from pg_policy where polrelid='public.schedule_entries'::regclass
      and polname='current_schedule_only' and not polpermissive) as term_ok,
    not exists(select from public.student_sessions s left join public.student_access_log l on l.id=s.support_access_id
      where s.support_access_id is not null and (l.id is null or s.student_db_id is distinct from l.student
        or s.expires_at>l.expires_at or (not s.revoked and l.ended_at is not null))) as sessions_ok
), guard as (
  select checks.*,
    not exists(select from pg_depend d join funcs f on f.oid=d.refobjid
      where d.refclassid='pg_proc'::regclass and not exists(
        select from support_hooks t where d.classid='pg_trigger'::regclass and d.objid=t.oid))
    and not exists(select from pg_depend d join support_col a on a.attnum=d.refobjsubid
      where d.refclassid='pg_class'::regclass and d.refobjid='public.student_sessions'::regclass
        and not (d.classid='pg_constraint'::regclass and d.objid in (select oid from pg_constraint
          where conrelid='public.student_sessions'::regclass and conname='student_sessions_support_access_id_fkey'))
        and not (d.classid='pg_trigger'::regclass and d.objid in (select oid from support_hooks))) and not exists(select from pg_depend d where d.refclassid='pg_class'::regclass
      and d.refobjid in ('public.published_terms'::regclass,'public.student_access_log'::regclass)
      and d.classid='pg_rewrite'::regclass)
    and not exists(select from pg_constraint where contype='f'
      and confrelid in ('public.published_terms'::regclass,'public.student_access_log'::regclass)
      and not (conrelid='public.student_sessions'::regclass and conname='student_sessions_support_access_id_fkey'))
      as no_dependents,
    not exists(select from public.schedule_entries e join public.attendance a on a.schedule_entry_id=e.id
      where not exists(select from public.published_terms p where p.term=e.term_key))
    and not exists(select from pg_constraint where confrelid='public.schedule_entries'::regclass
      and contype='f' and (conrelid<>'public.attendance'::regclass or confdeltype not in ('r','a')))
    and not exists(select from pg_trigger where tgrelid='public.schedule_entries'::regclass
      and not tgisinternal and (tgtype::int & 8)<>0 and tgenabled in ('O','A')) as drafts_safe,
    has_database_privilege('postgres',current_database(),'CREATE') and has_schema_privilege('postgres','public','CREATE')
    and to_regnamespace('pbac_ops_history_'||'public.student_access_log'::regclass::oid::text) is null
    and pg_has_role('postgres',(select relowner from pg_class where oid='public.student_sessions'::regclass),'USAGE')
    and has_function_privilege('postgres','public.internal_admin_issue_student_session(uuid)','EXECUTE')
    and not has_function_privilege('authenticated','public.internal_admin_issue_student_session(uuid)','EXECUTE')
    and not has_function_privilege('anon','public.internal_admin_issue_student_session(uuid)','EXECUTE') as archive_ok
  from checks
)
select (functions_ok and hooks_ok and private_ok and term_ok and sessions_ok
  and no_dependents and drafts_safe and archive_ok) is true as ready,guard.*
from guard
) r;
