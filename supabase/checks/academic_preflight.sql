-- Aggregate counts only. Any conflicts must be resolved manually before install.
begin read only;
select
 (select count(*) from (select 1 from public.grades group by student_id,subject_id,academic_year,semester having count(*)>1) g) grade_duplicates,
 (select count(*) from (select 1 from public.attendance where schedule_entry_id is not null
 group by student_id,schedule_entry_id,(check_in_time at time zone 'Asia/Bangkok')::date having count(*)>1) a) attendance_duplicates,
 (select count(*) from public.schedule_entries a join public.schedule_entries b on a.id<b.id
  and a.day_of_week=b.day_of_week and (a.department_id=b.department_id and a.year=b.year or a.teacher_id=b.teacher_id or a.room_id=b.room_id)
  and int4range(a.period_start,a.period_start+a.period_span) && int4range(b.period_start,b.period_start+b.period_span)) slot_conflicts,
 (select count(*) from public.schedule_entries where teacher_id is null or subject_id is null or
   (room_id is null and coalesce(trim(room_name),'')<>'') or period_start+period_span>10) schedules_to_review,
 (select count(*) from public.attendance where schedule_entry_id is null) unlinked_history,
 to_regclass('public.schedule_term') is null as not_installed,
 to_regprocedure('public.staff_can(text)') is not null as staff_installed,
 exists(select from pg_available_extensions where name='btree_gist') as gist_available;
commit;
