-- Compare the schema name and number of events to rollback preflight.
-- Also run academic_revisions_preflight, academic_postflight and staff_postflight.
begin read only;
do $verify$
declare archive record; n integer:=0;
begin
 if to_regclass('public.academic_changes') is not null
    or exists (select from pg_attribute where attrelid in ('public.grades'::regclass,'public.attendance'::regclass)
      and attname='revision' and not attisdropped)
    or exists (select from pg_proc where pronamespace='public'::regnamespace and proname in
      ('require_academic_revision','log_academic_change','academic_history','edit_attendance','save_grade_changes'))
    or exists (select from pg_trigger where tgrelid in ('public.grades'::regclass,'public.attendance'::regclass)
      and tgname in ('check_grade_revision','check_attendance_revision','audit_grades','audit_attendance'))
    then raise exception 'Revision objects remain'; end if;
 for archive in
   select c.oid,c.relrowsecurity,s.oid as schema_id,s.nspname from pg_class c
   join pg_namespace s on s.oid=c.relnamespace
   where s.nspname ~ '^pbac_history_[0-9]+$' and c.relname='academic_changes'
 loop
   n:=n+1;
   if not archive.relrowsecurity
     or has_schema_privilege('anon',archive.schema_id,'USAGE')
     or has_schema_privilege('authenticated',archive.schema_id,'USAGE')
     or has_table_privilege('authenticated',archive.oid,'SELECT,INSERT,UPDATE,DELETE')
     or has_table_privilege('anon',archive.oid,'SELECT,INSERT,UPDATE,DELETE')
     or to_regclass(archive.nspname||'.academic_changes_event_id_seq') is null
     then raise exception 'Review archived history privileges and sequence'; end if;
 end loop;
 if n=0 then raise exception 'Missing archived history'; end if;
end $verify$;
select 'VERIFIED' as rollback_status,s.nspname as archive_schema,
  (xpath('/row/total/text()',query_to_xml(format('select count(*) as total from %I.academic_changes',s.nspname),
    false,true,'')))[1]::text::bigint as preserved_events
from pg_namespace s where s.nspname ~ '^pbac_history_[0-9]+$'
  and to_regclass(s.nspname||'.academic_changes') is not null
order by s.nspname;
commit;
