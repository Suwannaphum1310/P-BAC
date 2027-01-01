begin read only;
do $$
begin
 if (select count(*) from pg_constraint where conrelid='public.schedule_entries'::regclass
      and contype='x' and conname in ('slot_class','slot_teacher','slot_room'))<>3
   or exists(select from pg_constraint where conrelid='public.schedule_entries'::regclass
      and conname='schedule_entries_department_id_day_of_week_period_start_key')
   or not exists(select from pg_constraint where conrelid='public.grades'::regclass and conname='grade_per_term' and contype='u')
   or not exists(select from pg_index where indexrelid='public.attendance_per_day'::regclass and indisvalid and indisunique)
   or (select count(*) from pg_constraint where contype='f' and confdeltype='r' and
        ((conrelid='public.grades'::regclass and confrelid in ('public.students'::regclass,'public.subjects'::regclass))
        or (conrelid='public.attendance'::regclass and confrelid in ('public.students'::regclass,'public.schedule_entries'::regclass))
        or (conrelid='public.schedule_entries'::regclass and confrelid='public.departments'::regclass)))<>5
   then raise exception 'Incomplete academic constraints'; end if;
 if public.active_schedule_term() is null
   or has_table_privilege('authenticated','public.subjects','DELETE')
   or has_table_privilege('authenticated','public.students','DELETE')
   or has_table_privilege('authenticated','public.schedule_term','INSERT,UPDATE,DELETE')
   or has_table_privilege('authenticated','public.academic_archive','INSERT,UPDATE,DELETE')
   or has_function_privilege('anon','public.mark_unchecked_present(uuid,uuid[],timestamptz)','EXECUTE')
   or has_function_privilege('anon','public.archive_academic(text,uuid,boolean)','EXECUTE')
   or coalesce(has_function_privilege('anon',coalesce(
     to_regprocedure('public.switch_schedule_term(integer,integer,text)'),
     to_regprocedure('public.switch_schedule_term(integer,integer)')),'EXECUTE'),true)
   then raise exception 'Check academic privileges'; end if;
end $$;
select 'VERIFIED' as academic_checks;
commit;
