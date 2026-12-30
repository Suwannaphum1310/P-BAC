-- Run after academic_to_staff.sql, followed by staff_postflight.sql.
begin read only;
do $$
begin
 if to_regclass('public.academic_archive') is not null or to_regclass('public.schedule_term') is not null
    or to_regclass('public.attendance_per_day') is not null
    or exists(select from pg_attribute where attrelid='public.schedule_entries'::regclass
        and attname='term_key' and not attisdropped)
    or exists(select from pg_proc where pronamespace='public'::regnamespace and proname in
       ('switch_schedule_term','active_schedule_term','academic_visible','archive_academic',
        'academic_impact','academic_guard','mark_unchecked_present'))
    or exists(select from pg_constraint where connamespace='public'::regnamespace
      and conname in ('grade_per_term','slot_class','slot_teacher','slot_room'))
 then raise exception 'Unexpected academic objects remain'; end if;

 if (select count(*) from pg_constraint where connamespace='public'::regnamespace and
   ((conname in ('grades_student_id_fkey','grades_subject_id_fkey','attendance_student_id_fkey',
       'schedule_entries_department_id_fkey') and confdeltype='c')
    or (conname='attendance_schedule_entry_id_fkey' and confdeltype='n')
    or (conname='schedule_entries_department_id_day_of_week_period_start_key' and contype='u')))<>6
 then raise exception 'Legacy constraints not restored'; end if;

 if (select count(*) from pg_proc p join (values
   ('public.staff_schedule()','7e3dfa847119b0695f2e425a43926d52'),
   ('public.staff_class_roster()','838c430e1f028e7aa14ffc5c9a7bc662'),
   ('public.student_results(uuid)','290d338ff25c4aa4c3cd9b47e788e24c')
 ) expected(signature,body_hash) on p.oid=to_regprocedure(signature)
 where md5(regexp_replace(p.prosrc,'[[:space:]]+',' ','g'))=body_hash
 and p.prosecdef and has_function_privilege('authenticated',p.oid,'execute'))<>3
 then raise exception 'Legacy RPC mismatch'; end if;
 if has_table_privilege('anon','public.students','DELETE') or has_table_privilege('anon','public.subjects','DELETE')
    or not has_table_privilege('authenticated','public.students','DELETE')
    or not has_table_privilege('authenticated','public.subjects','DELETE')
 then raise exception 'Unexpected grant after rollback'; end if;
end $$;
select 'VERIFIED' as academic_rollback;
commit;
