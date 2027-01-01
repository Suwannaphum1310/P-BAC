-- Local disposable restore only. Run as postgres via psql with ON_ERROR_STOP.
begin;
do $$ begin
 if current_database() not like 'pbac_trial%' then raise exception 'Expected disposable pbac_trial database'; end if;
end $$;
create function pg_temp.qa(n int) returns uuid language sql immutable as $$ select md5('pbac-academic-qa-'||n)::uuid $$;
insert into auth.users(id,email,raw_user_meta_data) select pg_temp.qa(n),'pbac-qa-'||n||'@example.invalid','{}'::jsonb from generate_series(1,3) n;
update profiles set status='active',must_change_password=false where user_id in (pg_temp.qa(1),pg_temp.qa(2),pg_temp.qa(3));
insert into user_roles(user_id,role) values(pg_temp.qa(1),'admin'),(pg_temp.qa(2),'teacher'),(pg_temp.qa(3),'teacher');
insert into departments(id,code,name) values(pg_temp.qa(4),'QA','QA'),(pg_temp.qa(5),'QA-HV','QA-HV');
insert into teachers(id,user_id,name) select pg_temp.qa(n+4),pg_temp.qa(n),'QA-T'||n from generate_series(2,3)n;
insert into teachers(id,name) values(pg_temp.qa(17),'QA-3');
insert into subjects(id,name,code,department_id,credits) values(pg_temp.qa(8),'QA','QA',pg_temp.qa(4),3);
insert into rooms(id,name) select pg_temp.qa(n),'QA-R'||n from generate_series(9,10)n;
insert into students(id,student_id,first_name,last_name,year,department_id,status)
 select pg_temp.qa(n),'QA'||n,'QA','QA',case when n=13 then 2 else 1 end,pg_temp.qa(case when n=14 then 5 else 4 end),'active' from generate_series(11,16)n;
insert into student_sessions(token,student_db_id) values(pg_temp.qa(90),pg_temp.qa(11)),(pg_temp.qa(91),pg_temp.qa(12));
-- The staff operations release requires credentials and a complete draft.
-- Only add credentials to this test's own fixtures.
do $$ begin
 if to_regprocedure('public.term_readiness(integer)') is not null then
   insert into student_credentials(student_db_id,password_hash)
     select pg_temp.qa(n),public.pbac_hash_password(gen_random_uuid()::text) from generate_series(11,16)n;
   insert into subjects(id,name,code,department_id,credits) values(pg_temp.qa(18),'QA Draft','QA-DRAFT',pg_temp.qa(4),3);
 end if;
end $$;
create function pg_temp.qa_switch(current_key int,new_key int) returns void language plpgsql as $$
begin
 if to_regprocedure('public.term_readiness(integer)') is not null then
   perform public.switch_schedule_term(current_key,new_key,public.term_readiness(new_key)->>'version');
 else
   perform public.switch_schedule_term(current_key,new_key);
 end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.qa(1)::text,true);
do $$
declare
 d uuid:=pg_temp.qa(4); u uuid:=pg_temp.qa(8); c uuid:=pg_temp.qa(20);
 s uuid:=pg_temp.qa(11); t uuid:=pg_temp.qa(12); w uuid:=pg_temp.qa(13); v uuid:=pg_temp.qa(14);
 pupil_group record; slot int:=0;
 dt timestamptz:='2026-12-09 19:00+07'; res int;
begin
 if not public.staff_can('academic') then raise exception 'owner unavailable'; end if;
 insert into schedule_entries(id,department_id,year,day_of_week,period_start,period_span,subject_id,teacher_id,room_id,subject_name)
 values(c,d,1,'พุธ',1,2,u,pg_temp.qa(6),pg_temp.qa(9),'QA'),(pg_temp.qa(21),d,2,'พุธ',1,2,u,pg_temp.qa(7),pg_temp.qa(10),'QA'),
 (pg_temp.qa(22),d,3,'พุธ',3,1,u,pg_temp.qa(7),pg_temp.qa(10),'QA');
 for j in 1..3 loop
  begin
   insert into schedule_entries(department_id,year,day_of_week,period_start,subject_id,teacher_id,room_id)
    values(d,case when j=1 then 1 else 3 end,'พุธ',2,u,case when j=2 then pg_temp.qa(6) when j=1 then pg_temp.qa(7) else pg_temp.qa(17) end,case when j=3 then pg_temp.qa(9) else null end);
   raise exception 'overlap not blocked';
  exception when exclusion_violation then null; end;
 end loop;
 begin
  insert into schedule_entries(department_id,year,day_of_week,period_start,subject_id,teacher_id)
   values(pg_temp.qa(5),3,'จันทร์',1,u,pg_temp.qa(6)); raise exception 'HV3 allowed';
 exception when check_violation then null; end;
 foreach w in array array[pg_temp.qa(13),v] loop
  begin
   perform public.mark_unchecked_present(c,array[t,w],dt);
   raise exception 'wrong roster' using errcode='XX000';
  exception when raise_exception then null; end;
 end loop;
 if exists(select from attendance where schedule_entry_id=c) then raise exception 'partial bulk'; end if;
 insert into attendance(student_id,schedule_entry_id,status,check_in_time,recorded_by)
 values(s,c,'absent',dt,auth.uid()),(pg_temp.qa(15),c,'excused',dt,auth.uid()),(pg_temp.qa(16),c,'late',dt,auth.uid());
 res:=mark_unchecked_present(c,array[s,t,pg_temp.qa(15),pg_temp.qa(16)],dt);
 if res<>1 or mark_unchecked_present(c,array[s,t],dt)<>0 or
   (select count(distinct status) from attendance where schedule_entry_id=c)<>4 then raise exception 'overwritten attendance'; end if;
 begin
  insert into attendance(student_id,schedule_entry_id,status,check_in_time) values(s,c,'late','2026-12-09 00:01+07');
  raise exception 'duplicate attendance';
 exception when unique_violation then null; end;
 perform mark_unchecked_present(c,array[s],'2026-12-10 00:01+07');
 insert into grades(student_id,subject_id,academic_year,semester,grade_point,credits)
 values(s,u,2569,1,4,3),(s,u,2569,2,3,3),(s,u,2568,1,2,3);
 begin
  insert into grades(student_id,subject_id,academic_year,semester) values(s,u,2569,1);
  raise exception 'duplicate grade';
 exception when unique_violation then null; end;
 if (select gpa from students where id=s) is distinct from 3 then raise exception 'GPAX'; end if;
 begin delete from subjects where id=u; raise exception 'subject delete'; exception when insufficient_privilege then null; end;
 begin delete from students where id=s; raise exception 'pupil delete'; exception when insufficient_privilege then null; end;
 begin delete from schedule_entries where id=c; raise exception 'schedule delete'; exception when foreign_key_violation then null; end;
 if (academic_impact('students',s)->>'grades')::int<>3 or (academic_impact('students',s)->>'attendance')::int<>2 then raise exception 'impact'; end if;
 begin
   perform archive_academic('subjects',u);
   raise exception 'archived active subject' using errcode='XX000';
 exception when raise_exception then null; end;
 begin
   update schedule_entries set period_start=6 where id=c;
   raise exception 'changed historic period' using errcode='XX000';
 exception when raise_exception then null; end;
 perform archive_academic('students',s);
 begin
   perform student_results(pg_temp.qa(90));
   raise exception 'student session not revoked';
 exception when insufficient_privilege then null; end;
 if exists(select from staff_class_roster() where id=s) or exists(select from students where id=s) then raise exception 'student visible'; end if;
 perform archive_academic('students',s,true);
 if (select status from students where id=s) is distinct from 'active' then raise exception 'student restore'; end if;
 if to_regprocedure('public.term_readiness(integer)') is not null then
   for pupil_group in select distinct department_id,year from students where status='active' loop
     slot:=slot+1;
     insert into schedule_entries(department_id,year,day_of_week,period_start,subject_id,teacher_id)
       values(pupil_group.department_id,pupil_group.year,'อังคาร',slot,pg_temp.qa(18),pg_temp.qa(7));
     perform public.edit_term_draft(25691,jsonb_build_object(
       'department_id',pupil_group.department_id,'year',pupil_group.year,'day_of_week','อังคาร',
       'period_start',slot,'period_span',1,'subject_id',pg_temp.qa(18),'teacher_id',pg_temp.qa(7)));
   end loop;
   if exists(select from schedule_entries where term_key=25691) then raise exception 'draft visible'; end if;
 end if;
 perform pg_temp.qa_switch(0,25691);
 if exists(select from staff_schedule() where id=c) or exists(select from schedule_entries where id=c) then raise exception 'term isolation'; end if;
 if student_results(pg_temp.qa(91))#>>'{attendance,0,subject_name}' is distinct from 'QA' then raise exception 'lost previous subject name'; end if;
 perform archive_academic('subjects',u);
 if exists(select from subjects where id=u) then raise exception 'subject visible'; end if;
 perform archive_academic('subjects',u,true);
 insert into schedule_entries(department_id,year,day_of_week,period_start,subject_id,teacher_id,room_id)
 values(d,1,'พุธ',1,u,pg_temp.qa(6),pg_temp.qa(9));
 begin
   perform pg_temp.qa_switch(0,25692);
   raise exception 'stale switch accepted' using errcode='XX000';
 exception when raise_exception then null; end;
 perform pg_temp.qa_switch(25691,0);
 if (select count(*) from grades where student_id=s)<>3 or (select count(*) from attendance where schedule_entry_id=c)<>5 then raise exception 'lost history'; end if;
end $$;
select set_config('request.jwt.claim.sub',pg_temp.qa(2)::text,true);
do $$ begin
 if (select count(*) from staff_class_roster())<>4 then raise exception 'teacher roster'; end if;
 begin perform archive_academic('students',pg_temp.qa(11)); raise exception 'role escalation'; exception when insufficient_privilege then null; end;
 begin perform pg_temp.qa_switch(0,25691); raise exception 'term escalation'; exception when insufficient_privilege then null; end;
 if mark_unchecked_present(pg_temp.qa(20),array[pg_temp.qa(11)],'2026-12-11 09:00+07')<>1 then raise exception 'teacher bulk'; end if;
end $$;
rollback;
select 'PASS';