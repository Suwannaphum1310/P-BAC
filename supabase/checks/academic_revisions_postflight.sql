-- Read-only verification after 20261231_academic_revisions.sql.
begin read only;
do $$
declare fn regprocedure;
begin
  if (select count(*) from information_schema.columns
      where table_schema='public' and table_name in ('grades','attendance')
      and column_name='revision' and is_nullable='NO' and data_type='uuid')<>2
    or (select count(*) from pg_trigger where tgenabled in ('O','A') and
      ((tgrelid='public.grades'::regclass and tgname in ('audit_grades','check_grade_revision'))
       or (tgrelid='public.attendance'::regclass and tgname in ('audit_attendance','check_attendance_revision'))))<>4
    then raise exception 'Missing academic concurrency guards'; end if;
  if not (select relrowsecurity from pg_class where oid='public.academic_changes'::regclass)
    or has_table_privilege('authenticated','public.academic_changes','SELECT,INSERT,UPDATE,DELETE')
    or has_table_privilege('anon','public.academic_changes','SELECT,INSERT,UPDATE,DELETE')
    then raise exception 'Check audit visibility'; end if;
  foreach fn in array array[
    'public.academic_history(text,uuid,uuid,integer,integer,date,bigint)'::regprocedure,
    'public.edit_attendance(uuid,uuid,uuid,text)'::regprocedure,
    'public.save_grade_changes(uuid,integer,integer,jsonb)'::regprocedure]
  loop
    if has_function_privilege('anon',fn,'EXECUTE') or not has_function_privilege('authenticated',fn,'EXECUTE')
      then raise exception 'Check academic function permissions'; end if;
  end loop;
end $$;
select 'VERIFIED' as academic_revisions;
commit;
