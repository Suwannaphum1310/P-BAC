-- Before 20261231_academic_revisions. Inspect the SQL Editor installer (postgres) without changing the caller's role.
-- One SELECT. No row contents are returned. Resolve every blocker before installing.
begin read only;
with targets as (
  select oid,relname,relowner,relrowsecurity
  from pg_class where relnamespace='public'::regnamespace and relname in ('grades','attendance') and relkind='r'
), required(tbl,col,typ) as (
  select t.relname,v.col,v.typ from targets t cross join (values
    ('id','uuid'),('student_id','uuid')) v(col,typ)
  union all values
    ('grades','subject_id','uuid'),('grades','semester','integer'),('grades','academic_year','integer'),
    ('grades','grade_point','numeric'),('grades','grade_letter','character varying'),('grades','credits','numeric'),
    ('grades','score','numeric'),('grades','max_score','numeric'),('grades','conduct','integer'),('grades','analysis','integer'),
    ('attendance','schedule_entry_id','uuid'),('attendance','check_in_time','timestamp with time zone'),
    ('attendance','recorded_by','uuid'),('attendance','status','text'),
    ('profiles','user_id','uuid'),('profiles','full_name','text')
), expected(sig,body_hash) as (
  values ('public.staff_can(text)','e38e16af793c6f9b029e48856a776509'),
    ('public.staff_class_access(uuid,uuid,uuid)','c7237b84f3f5caf6581c81503ab62d82'),
    ('public.staff_class_roster()','01712d0f786fbba8d121ac9b9b9790b0'),
    ('public.staff_schedule()','4cb74e60fa0a12a07e39189008827db9'),
    ('public.academic_visible(text,uuid)','67b5e3c1bfd5a917e00a0f9d17e06988'),
    ('public.academic_guard()','25d21c4c655fd4bf92aea9c4b84163bd'),
    ('public.staff_refresh_gpa()','f4e378883dc25c00a627da6da8d7aac5'),
    ('public.mark_unchecked_present(uuid,uuid[],timestamp with time zone)','92db19d85fac7502fec6a141e81f4fa9')
), checks as (
  select
    (select count(*)=2 from targets) and not exists (
      select from required r where not exists (
        select from pg_attribute a where a.attrelid=to_regclass('public.'||r.tbl)
          and a.attname=r.col and a.atttypid=to_regtype(r.typ) and not a.attisdropped)) as columns_ok,
    (select count(*)=8 from expected e join pg_proc p on p.oid=to_regprocedure(e.sig)
      where md5(replace(p.prosrc,chr(13),''))=e.body_hash)
      and to_regprocedure('auth.uid()') is not null
      and to_regprocedure('pg_catalog.gen_random_uuid()') is not null as functions_ok,
    has_schema_privilege('postgres','public','CREATE') and has_database_privilege('postgres',current_database(),'CREATE')
      and not exists (select from targets where not pg_has_role('postgres',relowner,'USAGE')) as installer_ok,
    not exists (select from targets where not relrowsecurity
      or has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE')
      or not (has_table_privilege('authenticated',oid,'SELECT') and has_table_privilege('authenticated',oid,'INSERT')
          and has_table_privilege('authenticated',oid,'UPDATE') and has_table_privilege('authenticated',oid,'DELETE')))
      and (select count(*)=4 from pg_policy p join targets t on t.oid=p.polrelid
        where p.polcmd='*' and ((p.polname='teaching_records' and p.polpermissive)
          or (not p.polpermissive and p.polname=case when t.relname='grades' then 'grade_scope' else 'attendance_scope' end))) as policies_ok,
    exists(select from pg_constraint where conrelid=to_regclass('public.grades')
      and conname='grade_per_term' and contype='u' and convalidated)
      and exists(select from pg_index where indexrelid=to_regclass('public.attendance_per_day')
        and indrelid=to_regclass('public.attendance') and indisvalid and indisunique)
      and (select count(*)=3 from pg_trigger g join targets t on t.oid=g.tgrelid
        where g.tgenabled in ('O','A') and
          ((t.relname='grades' and tgname='staff_refresh_gpa' and tgfoid=to_regprocedure('public.staff_refresh_gpa()'))
           or (tgname=case when t.relname='grades' then 'protect_grades' else 'protect_attendance' end
               and tgfoid=to_regprocedure('public.academic_guard()')))) as integrity_ok,
    not exists(select from pg_attribute where attrelid in (select oid from targets)
      and attname='revision' and not attisdropped)
      and not exists(select from pg_class where relnamespace='public'::regnamespace
        and relname in ('academic_changes','academic_changes_event_id_seq','academic_changes_pkey','academic_changes_lookup'))
      and to_regtype('public.academic_changes') is null
      and not exists(select from pg_proc where pronamespace='public'::regnamespace and proname in
        ('require_academic_revision','log_academic_change','academic_history','edit_attendance','save_grade_changes'))
      and not exists(select from pg_trigger where tgrelid in (select oid from targets)
        and tgname in ('check_grade_revision','check_attendance_revision','audit_grades','audit_attendance')) as names_free,
    not exists(select from pg_locks where relation in (select oid from targets)
      and database=(select oid from pg_database where datname=current_database())
      and pid is distinct from pg_backend_pid()) as tables_idle
)
select coalesce(columns_ok and functions_ok and installer_ok and policies_ok and integrity_ok and names_free and tables_idle,false) as ready,
  checks.*, current_user as checked_by, current_setting('transaction_read_only') as read_only,
  'postgres' as installer_role, (select count(*) from public.grades) grade_rows,
  (select count(*) from public.attendance) attendance_rows,
  (select sum(pg_total_relation_size(oid)) from targets) table_bytes
from checks;
commit;
