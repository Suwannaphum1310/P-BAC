-- Only after installation. Stop writes before rollback. Check the named archive after commit.
begin read only;
select r.*, 'pbac_history_'||'public.academic_changes'::regclass::oid::text as archive_schema,
  (select count(*) from public.academic_changes) as events_to_preserve
from (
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
) r;
commit;
