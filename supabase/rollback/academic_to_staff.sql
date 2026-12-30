-- Revert only 20261230_academic_integrity to the 20261229 Staff Portal.
-- Stop clients and back up first. This reinstates the old cascading foreign keys.
-- Never flatten terms, restore archived users, or silently drop third-party dependencies.
begin;
set local lock_timeout='5s';
set local search_path=pg_catalog,public;
lock table public.schedule_term, public.academic_archive, public.schedule_entries,
  public.attendance, public.grades, public.students, public.subjects in access exclusive mode;

do $guard$
declare checks record;
begin
  select * into checks from (
select
 (select count(*) from public.academic_archive) as archived_items,
 (select count(*) from public.schedule_entries where term_key<>0) as nonlegacy_periods,
 (select count(*) from (select 1 from public.schedule_entries
   group by department_id,day_of_week,period_start having count(*)>1) s) as legacy_slot_conflicts,
 (select count(*)=1 and min(term)=0 from public.schedule_term) as legacy_term_active,
 (select count(*)=3 from pg_proc p join (values
   ('public.staff_schedule()','ca436116f626be45abc33b3376a29e23'),
   ('public.staff_class_roster()','b2303ccda4a98d3002171fce78c80cf7'),
   ('public.student_results(uuid)','c235a5281f89edc60f073d25252937be')
 ) expected(signature,body_hash) on p.oid=to_regprocedure(signature)
 where md5(regexp_replace(p.prosrc,'[[:space:]]+',' ','g'))=body_hash) as known_rpcs
  ) q;
  if checks.archived_items>0 or checks.nonlegacy_periods>0
     or checks.legacy_slot_conflicts>0 or checks.legacy_term_active is not true
     or not checks.known_rpcs then
    raise exception 'Unsafe academic rollback. Run academic_rollback_preflight.sql and keep the current schema.';
  end if;
  if (select count(*) from pg_policies where schemaname='public'
      and tablename in ('subjects','students') and policyname='staff_gate_delete'
      and permissive='RESTRICTIVE' and cmd='DELETE')<>2 then
    raise exception 'Missing Staff Portal delete policies';
  end if;
end $guard$;

drop trigger protect_schedule on public.schedule_entries;
drop trigger protect_attendance on public.attendance;
drop trigger protect_grades on public.grades;
drop policy active_grade_delete on public.grades;
drop policy active_attendance_delete on public.attendance;
drop policy current_schedule_only on public.schedule_entries;
drop policy active_subject on public.subjects;
drop policy active_student on public.students;

-- Restore RPC bodies from 20261229_staff_portal.sql, preserving their existing grants.
create or replace function public.staff_schedule() returns setof public.schedule_entries
language sql stable security definer set search_path = '' as $$
  select e.* from public.schedule_entries e
  where (select public.staff_can('academic')) or
    ((select public.staff_can('teaching')) and e.teacher_id in
      (select t.id from public.teachers t where t.user_id = auth.uid()))
  order by e.day_of_week, e.period_start
$$;

create or replace function public.staff_class_roster()
returns table (id uuid, student_id text, first_name text, last_name text, department_id uuid,
               year integer, status text, gpa numeric)
language sql stable security definer set search_path = '' as $$
  select s.id,s.student_id::text,s.first_name::text,s.last_name::text,s.department_id,
         s.year::int,s.status::text,s.gpa::numeric
  from public.students s where public.staff_class_access(s.id,null,null)
$$;

create or replace function public.student_results(_token uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare sid uuid;
begin
  select s.id into sid from public.pbac_student_from_token(_token) s;
  if sid is null then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'grades', coalesce((select jsonb_agg(to_jsonb(g) || jsonb_build_object('subjects',
       jsonb_build_object('id', b.id, 'name', b.name, 'code', b.code))
       order by g.academic_year desc, g.semester desc)
       from public.grades g left join public.subjects b on b.id=g.subject_id where g.student_id=sid),'[]'::jsonb),
    'attendance', coalesce((select jsonb_agg(to_jsonb(r) order by r.check_in_time desc)
       from public.attendance r where r.student_id=sid),'[]'::jsonb)
  );
end $$;

drop function public.mark_unchecked_present(uuid,uuid[],timestamptz);
drop function public.academic_guard();
drop function public.academic_impact(text,uuid);
drop function public.archive_academic(text,uuid,boolean);
drop function public.academic_visible(text,uuid);
drop function public.switch_schedule_term(int,int);

alter table public.schedule_entries
 drop constraint slot_class, drop constraint slot_teacher, drop constraint slot_room,
 drop constraint schedule_entries_department_id_fkey,
 add constraint schedule_entries_department_id_fkey foreign key(department_id)
   references public.departments(id) on delete cascade,
 add constraint schedule_entries_department_id_day_of_week_period_start_key
   unique(department_id,day_of_week,period_start),
 drop column term_key;
drop function public.active_schedule_term();
drop table public.schedule_term;
drop table public.academic_archive;
drop index public.attendance_per_day;
alter table public.attendance
 drop constraint attendance_student_id_fkey, drop constraint attendance_schedule_entry_id_fkey,
 add constraint attendance_student_id_fkey foreign key(student_id) references public.students(id) on delete cascade,
 add constraint attendance_schedule_entry_id_fkey foreign key(schedule_entry_id) references public.schedule_entries(id) on delete set null;
alter table public.grades
 drop constraint grade_per_term, drop constraint grades_student_id_fkey, drop constraint grades_subject_id_fkey,
 add constraint grades_student_id_fkey foreign key(student_id) references public.students(id) on delete cascade,
 add constraint grades_subject_id_fkey foreign key(subject_id) references public.subjects(id) on delete cascade;

-- Restore authenticated staff actions behind RLS. Do not restore anonymous DELETE.
-- btree_gist may be shared with other features and is deliberately left installed.
grant delete on public.students,public.subjects to authenticated;
do $verify$
begin
 if has_table_privilege('anon','public.students','DELETE')
   or has_table_privilege('anon','public.subjects','DELETE')
   or has_function_privilege('anon','public.staff_schedule()','EXECUTE')
   or not has_function_privilege('anon','public.student_results(uuid)','EXECUTE')
   or exists(select from pg_attribute where attrelid='public.schedule_entries'::regclass
     and attname='term_key' and not attisdropped)
   or (select count(*) from pg_constraint where conrelid='public.schedule_entries'::regclass
     and conname='schedule_entries_department_id_day_of_week_period_start_key' and contype='u')<>1
 then raise exception 'Academic rollback failed verification'; end if;
end $verify$;
notify pgrst, 'reload schema';
commit;
