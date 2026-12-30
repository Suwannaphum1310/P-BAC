-- Run once after 20261229_staff_portal.sql. No automatic deduplication.
begin;
set local lock_timeout='5s';
create extension if not exists btree_gist with schema extensions;
set local search_path=public,extensions,pg_catalog;
lock table public.schedule_entries, public.attendance, public.grades in access exclusive mode;
do $$ begin
  if exists(select 1 from grades group by student_id,subject_id,academic_year,semester having count(*)>1)
    or exists(select 1 from attendance where schedule_entry_id is not null
      group by student_id,schedule_entry_id,(check_in_time at time zone 'Asia/Bangkok')::date having count(*)>1)
  then raise exception 'Duplicate records: review academic_preflight.sql before retrying'; end if;
end $$;

alter table grades add constraint grade_per_term unique(student_id,subject_id,academic_year,semester),
 drop constraint grades_student_id_fkey, drop constraint grades_subject_id_fkey,
 add foreign key(student_id) references students(id) on delete restrict,
 add foreign key(subject_id) references subjects(id) on delete restrict;
alter table attendance drop constraint attendance_student_id_fkey, drop constraint attendance_schedule_entry_id_fkey,
 add foreign key(student_id) references students(id) on delete restrict,
 add foreign key(schedule_entry_id) references schedule_entries(id) on delete restrict;
create unique index attendance_per_day on attendance
 (student_id,schedule_entry_id,((check_in_time at time zone 'Asia/Bangkok')::date));

-- Zero keeps legacy timetables intact without guessing their academic year.
create table public.schedule_term (
 singleton boolean primary key default true check(singleton),
 term integer not null check(term=0 or (term between 25001 and 29993 and term%10 between 1 and 3))
);
insert into schedule_term(term) values (0);
alter table schedule_term enable row level security;
revoke all on schedule_term from public,anon,authenticated;
grant select on schedule_term to anon,authenticated;
create policy read_term on schedule_term for select using(true);
create function public.active_schedule_term() returns int language sql stable set search_path=''
as $$ select term from public.schedule_term $$;
create function public.switch_schedule_term(expected int, target int) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.staff_can('academic') then raise insufficient_privilege; end if;
 update public.schedule_term set term=target where term=expected;
 if not found then raise exception 'ตารางมีการเปลี่ยนแปลง กรุณาโหลดใหม่'; end if;
end $$;
revoke all on function switch_schedule_term(int,int) from public,anon;
grant execute on function switch_schedule_term(int,int) to authenticated;

alter table schedule_entries
 drop constraint schedule_entries_department_id_day_of_week_period_start_key,
 drop constraint schedule_entries_department_id_fkey,
 add foreign key(department_id) references departments(id) on delete restrict,
 add column term_key integer not null default 0;
alter table schedule_entries alter column term_key set default public.active_schedule_term();
alter table schedule_entries
 add constraint slot_class exclude using gist
 (term_key with =,department_id with =,year with =,day_of_week with =,int4range(period_start,period_start+period_span) with &&),
 add constraint slot_teacher exclude using gist
 (term_key with =,teacher_id with =,day_of_week with =,int4range(period_start,period_start+period_span) with &&)
 where (teacher_id is not null),
 add constraint slot_room exclude using gist
 (term_key with =,room_id with =,day_of_week with =,int4range(period_start,period_start+period_span) with &&)
 where (room_id is not null);
create policy current_schedule_only on schedule_entries as restrictive for all to anon,authenticated
 using(term_key=(select public.active_schedule_term()))
 with check(term_key=(select public.active_schedule_term()));
create or replace function public.staff_schedule() returns setof public.schedule_entries
language sql stable security definer set search_path='' as $$
 select e.* from public.schedule_entries e where e.term_key=public.active_schedule_term() and
 (public.staff_can('academic') or (public.staff_can('teaching') and e.teacher_id in
   (select t.id from public.teachers t where t.user_id=auth.uid())))
 order by e.day_of_week,e.period_start
$$;

-- Archives keep original IDs, links and scores. Only the responsible duty can restore.
create table public.academic_archive(
 kind text check(kind in ('students','subjects')), item uuid, label text not null,
 previous_status text, archived_at timestamptz not null default now(), primary key(kind,item));
alter table academic_archive enable row level security;
revoke all on academic_archive from public,anon,authenticated;
grant select on academic_archive to authenticated;
create policy archive_read on academic_archive for select to authenticated
 using(public.staff_can(case kind when 'students' then 'registrar' else 'academic' end));
create function public.academic_visible(k text, target uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select not exists(select from public.academic_archive where kind=k and item=target)
$$;
create policy active_subject on subjects as restrictive for select to anon,authenticated
 using(public.academic_visible('subjects',id));
create policy active_student on students as restrictive for select to anon,authenticated
 using(public.academic_visible('students',id));
revoke delete on students,subjects from public,anon,authenticated;
create function public.archive_academic(k text,target uuid,restore boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare title text; state text;
begin
 if k not in ('students','subjects') or not public.staff_can(case k when 'students' then 'registrar' else 'academic' end)
   then raise insufficient_privilege; end if;
 if k='students' then
   select student_id,status into strict title,state from public.students where id=target for update;
 else
   select code||' '||name into strict title from public.subjects where id=target for update;
 end if;
 if restore then
   delete from public.academic_archive where kind=k and item=target returning previous_status into strict state;
   if k='students' then update public.students set status=state where id=target; end if;
 else
   if k='subjects' and exists(select from public.schedule_entries where subject_id=target and term_key=public.active_schedule_term())
     then raise exception 'วิชายังอยู่ในตารางเรียนปัจจุบัน'; end if;
   insert into public.academic_archive(kind,item,label,previous_status) values(k,target,title,state);
   if k='students' then
     update public.students set status='suspended' where id=target;
     update public.student_sessions set revoked=true where student_db_id=target and not revoked;
   end if;
 end if;
end $$;
revoke all on function archive_academic(text,uuid,boolean) from public,anon;
grant execute on function archive_academic(text,uuid,boolean) to authenticated;

create function public.academic_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare e public.schedule_entries; pupil public.students;
begin
 if tg_table_name='schedule_entries' then
   if tg_op='UPDATE' and old.term_key<>new.term_key then raise exception 'ย้ายคาบข้ามภาคเรียนไม่ได้'; end if;
   if tg_op='UPDATE' and old is distinct from new and exists(select from public.attendance where schedule_entry_id=old.id)
     then raise exception 'ไม่สามารถแก้คาบที่มีประวัติเช็กชื่อ'; end if;
   if new.period_start + new.period_span > 10 then raise exception 'คาบเรียนเกินคาบ 9'; end if;
   if new.subject_id is null or new.teacher_id is null or
      (new.room_id is null and coalesce(trim(new.room_name),'')<>'')
     then raise exception 'กรุณาเลือกวิชา อาจารย์ และห้องจากรายการ'; end if;
   perform 1 from public.subjects where id=new.subject_id for share;
   if not public.academic_visible('subjects',new.subject_id) then raise exception 'วิชาถูกเก็บถาวร'; end if;
   return new;
 end if;
 select * into strict pupil from public.students where id=new.student_id for no key update;
 if not public.academic_visible('students',new.student_id) then raise exception 'นักศึกษาถูกเก็บถาวร'; end if;
 if tg_table_name='attendance' then
   select * into strict e from public.schedule_entries where id=new.schedule_entry_id for share;
   if e.term_key<>public.active_schedule_term() or pupil.status is distinct from 'active'
     or pupil.department_id is distinct from e.department_id or pupil.year is distinct from e.year
     then raise exception 'นักศึกษาไม่ตรงกับสาขาและชั้นปีของคาบนี้'; end if;
   if tg_op='UPDATE' and (old.student_id<>new.student_id or old.schedule_entry_id is distinct from new.schedule_entry_id
     or (old.check_in_time at time zone 'Asia/Bangkok')::date<>(new.check_in_time at time zone 'Asia/Bangkok')::date)
     then raise exception 'ไม่สามารถย้ายประวัติการเช็กชื่อ'; end if;
 else
   if tg_op='UPDATE' and (old.student_id,old.subject_id,old.academic_year,old.semester)
     is distinct from (new.student_id,new.subject_id,new.academic_year,new.semester)
     then raise exception 'ไม่สามารถย้ายเกรดไปยังรายการอื่น'; end if;
   perform 1 from public.subjects where id=new.subject_id for share;
   if not public.academic_visible('subjects',new.subject_id) then raise exception 'วิชาถูกเก็บถาวร'; end if;
 end if;
 return new;
end $$;
revoke all on function public.academic_guard() from public,anon,authenticated;
create trigger protect_schedule before insert or update on schedule_entries for each row execute function academic_guard();
create trigger protect_attendance before insert or update on attendance for each row execute function academic_guard();
create trigger protect_grades before insert or update on grades for each row execute function academic_guard();

create function public.mark_unchecked_present(entry_id uuid, pupils uuid[], at_time timestamptz)
returns int language plpgsql security invoker set search_path='' as $$
declare added int;
begin
 insert into public.attendance(student_id,schedule_entry_id,status,check_in_time,recorded_by)
 select distinct p,entry_id,'present',at_time,auth.uid() from unnest(pupils) p
 on conflict do nothing;
 get diagnostics added=row_count;
 return added;
end $$;
revoke all on function mark_unchecked_present(uuid,uuid[],timestamptz) from public,anon;
grant execute on function mark_unchecked_present(uuid,uuid[],timestamptz) to authenticated;

create function public.academic_impact(k text,target uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if k not in ('students','subjects') or not public.staff_can(case k when 'students' then 'registrar' else 'academic' end)
   then raise insufficient_privilege; end if;
 return jsonb_build_object(
   'grades',(select count(*) from public.grades where case k when 'students' then student_id else subject_id end=target),
   'attendance',(select count(*) from public.attendance a left join public.schedule_entries e on e.id=a.schedule_entry_id
     where case k when 'students' then a.student_id else e.subject_id end=target),
   'scheduled',k='subjects' and exists(select from public.schedule_entries where subject_id=target and term_key=public.active_schedule_term()));
end $$;
revoke all on function academic_impact(text,uuid) from public,anon;
grant execute on function academic_impact(text,uuid) to authenticated;
create policy active_grade_delete on public.grades as restrictive for delete to authenticated
 using(public.academic_visible('students',student_id) and public.academic_visible('subjects',subject_id));
create policy active_attendance_delete on public.attendance as restrictive for delete to authenticated
 using(public.academic_visible('students',student_id) and exists(
   select from public.schedule_entries e where e.id=schedule_entry_id));
create or replace function public.staff_class_roster()
returns table (id uuid, student_id text, first_name text, last_name text, department_id uuid,
               year integer, status text, gpa numeric)
language sql stable security definer set search_path = '' as $$
  select s.id,s.student_id::text,s.first_name::text,s.last_name::text,s.department_id,
         s.year::int,s.status::text,s.gpa::numeric
  from public.students s where public.academic_visible('students',s.id) and public.staff_class_access(s.id,null,null)
$$;

-- Student Portal uses its own session token, not a Supabase staff identity.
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
    'attendance', coalesce((select jsonb_agg(to_jsonb(r) || jsonb_build_object('subject_name',e.subject_name) order by r.check_in_time desc)
       from public.attendance r left join public.schedule_entries e on e.id=r.schedule_entry_id where r.student_id=sid),'[]'::jsonb)
  );
end $$;

notify pgrst, 'reload schema';
commit;
