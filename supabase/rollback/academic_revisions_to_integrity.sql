-- Only undo 20261231_academic_revisions. Stop writers, back up, run rollback preflight.
-- Keep the latest grades/attendance. Retain every event, including deletes, outside public.
-- Old clients can overwrite each other again after this commit. Restore the prior web version.
begin;
set local lock_timeout='5s';
set local search_path=pg_catalog,public;
lock table public.grades,public.attendance,public.academic_changes in access exclusive mode;

do $guard$
declare ok boolean;
begin
 select ready into ok from (
with expected(sig,body_hash) as (
  values ('public.require_academic_revision()','69005f55703e4857eef0e52a465aa3f4'),
    ('public.log_academic_change()','70aca136bc5fd9975920477762e6486a'),
    ('public.academic_history(text,uuid,uuid,integer,integer,date,bigint)','b10024da26a046f7c99f1d44f07219a8'),
    ('public.edit_attendance(uuid,uuid,uuid,text)','8003095dc679e6658624c2dfaf6d0cdc'),
    ('public.save_grade_changes(uuid,integer,integer,jsonb)','db6ff219c9bfd73c4eaa83c666a89f44')
), cols as (
  select a.attrelid,a.attnum from pg_attribute a
  join pg_attrdef d on (d.adrelid,d.adnum)=(a.attrelid,a.attnum)
  where a.attrelid in ('public.grades'::regclass,'public.attendance'::regclass)
    and a.attname='revision' and a.atttypid='uuid'::regtype and a.attnotnull
    and not a.attisdropped and pg_get_expr(d.adbin,d.adrelid)='gen_random_uuid()'
), hooks(tbl,hook,fn,mask) as (
  values ('public.grades','check_grade_revision','public.require_academic_revision()',31),
    ('public.attendance','check_attendance_revision','public.require_academic_revision()',31),
    ('public.grades','audit_grades','public.log_academic_change()',29),
    ('public.attendance','audit_attendance','public.log_academic_change()',29)
), checks as (
 select
   (select count(*)=5 from expected e join pg_proc p on p.oid=to_regprocedure(e.sig)
     where md5(replace(p.prosrc,chr(13),''))=e.body_hash and pg_has_role(p.proowner,'USAGE')) as functions_ok,
   (select count(*)=4 from hooks h join pg_trigger t on t.tgrelid=to_regclass(h.tbl)
     and t.tgname=h.hook and t.tgfoid=to_regprocedure(h.fn) and t.tgtype=h.mask
     where not t.tgisinternal and t.tgenabled in ('O','A')) as triggers_ok,
   (select count(*)=2 from cols) as columns_ok,
   not exists (select from pg_depend d join cols c on d.refobjid=c.attrelid and d.refobjsubid=c.attnum
     where d.refclassid='pg_class'::regclass and d.classid<>'pg_attrdef'::regclass) as no_column_dependencies,
   not exists (select from pg_depend d join expected e on d.refobjid=to_regprocedure(e.sig)
     where d.refclassid='pg_proc'::regclass and not exists (
       select from hooks h join pg_trigger t on t.tgrelid=to_regclass(h.tbl) and t.tgname=h.hook
       where d.classid='pg_trigger'::regclass and d.objid=t.oid)) as no_function_dependencies,
   (select count(*)=3 from pg_class where oid in
      ('public.grades'::regclass,'public.attendance'::regclass,'public.academic_changes'::regclass)
      and relkind='r' and relrowsecurity and pg_has_role(relowner,'USAGE'))
     and not has_table_privilege('anon','public.academic_changes','SELECT,INSERT,UPDATE,DELETE')
     and not has_table_privilege('authenticated','public.academic_changes','SELECT,INSERT,UPDATE,DELETE')
     and has_database_privilege(current_database(),'CREATE')
     and to_regnamespace('pbac_history_'||'public.academic_changes'::regclass::oid::text) is null as archive_ok
)
select functions_ok and triggers_ok and columns_ok and no_column_dependencies
  and no_function_dependencies and archive_ok as ready, checks.*
from checks
 ) result;
 if ok is not true then raise exception 'Unsafe rollback: inspect academic_revisions_rollback_preflight.sql'; end if;
end $guard$;

drop trigger audit_grades on public.grades;
drop trigger audit_attendance on public.attendance;
drop trigger check_grade_revision on public.grades;
drop trigger check_attendance_revision on public.attendance;
drop function public.academic_history(text,uuid,uuid,integer,integer,date,bigint);
drop function public.edit_attendance(uuid,uuid,uuid,text);
drop function public.save_grade_changes(uuid,integer,integer,jsonb);
drop function public.require_academic_revision();
drop function public.log_academic_change();

-- SET SCHEMA moves the same table, indexes and owned identity sequence without copying rows.
-- A new schema per installation prevents overwriting an older archive on repeated rollbacks.
do $archive$
declare
  source_id oid := 'public.academic_changes'::regclass;
  dest text := 'pbac_history_'||source_id::text;
begin
  execute format('create schema %I',dest);
  execute format('revoke all on schema %I from public,anon,authenticated,service_role',dest);
  revoke all on public.academic_changes from public,anon,authenticated,service_role;
  revoke all on sequence public.academic_changes_event_id_seq from public,anon,authenticated,service_role;
  execute format('alter table public.academic_changes set schema %I',dest);
  if to_regclass(dest||'.academic_changes')::oid is distinct from source_id
    or has_schema_privilege('anon',dest,'USAGE') or has_schema_privilege('authenticated',dest,'USAGE')
    then raise exception 'Archive verification failed'; end if;
end $archive$;

alter table public.grades drop column revision restrict;
alter table public.attendance drop column revision restrict;
notify pgrst,'reload schema';
commit;
