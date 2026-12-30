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
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.qa(1)::text,true);
do $$
declare
 d uuid:=pg_temp.qa(4); u uuid:=pg_temp.qa(8); c uuid:=pg_temp.qa(20);
 s uuid:=pg_temp.qa(11); t uuid:=pg_temp.qa(12); w uuid:=pg_temp.qa(13); v uuid:=pg_temp.qa(14);
 dt timestamptz:='2026-12-09 19:00+07'; res int;
begin
 if not public.staff_can('academic') then raise exception 'owner unavailable'; end if;
 insert into schedule_entries(id,department_id,year,day_of_week,period_start,period_span,subject_id,teacher_id,room_id,subject_name)
 values(c,d,1,'พุธ',1,2,u,pg_temp.qa(6),pg_temp.qa(9),'QA'),(pg_temp.qa(21),d,2,'พุธ',1,2,u,pg_temp.qa(7),pg_temp.qa(10),'QA'),
 (pg_temp.qa(22),d,3,'พุธ',3,1,u,pg_temp.qa(7),pg_temp.qa(10),'QA');

end $$;
select set_config('request.jwt.claim.sub',pg_temp.qa(2)::text,true);
do $$
declare
 s uuid:=pg_temp.qa(11); u uuid:=pg_temp.qa(8); c uuid:=pg_temp.qa(20);
 a public.attendance; g public.grades; payload jsonb; first_id uuid;
begin
 if mark_unchecked_present(c,array[s],'2026-12-09 18:01+00')<>1
   or mark_unchecked_present(c,array[s],'2026-12-10 09:00+07')<>0 then raise exception 'bulk'; end if;
 select * into strict a from attendance where student_id=s and schedule_entry_id=c;
 perform edit_attendance(a.id,c,a.revision,'late');
 begin perform edit_attendance(a.id,c,a.revision,'absent'); raise exception 'stale attendance'; exception when sqlstate 'PT409' then null; end;
 begin perform edit_attendance(a.id,c,a.revision,null); raise exception 'stale cancel'; exception when sqlstate 'PT409' then null; end;
 begin update attendance set status='absent' where id=a.id; raise exception 'old client'; exception when sqlstate 'PT409' then null; end;
 if (select status from attendance where id=a.id)<>'late' then raise exception 'overwritten'; end if;
 select * into strict a from attendance where id=a.id;
 perform edit_attendance(a.id,c,a.revision,null);
 if (select count(*) from academic_history('attendance',s,c,null,null,'2026-12-01') where class_day='2026-12-10')<>3 then raise exception 'attendance log'; end if;
 payload:=jsonb_build_object('subject_id',u,'score',77,'grade_letter','3.5','grade_point',3.5,'credits',3,'max_score',100);
 perform save_grade_changes(s,2569,1,jsonb_build_array(payload));
 begin perform save_grade_changes(s,2569,1,jsonb_build_array(payload)); raise exception 'duplicate'; exception when sqlstate 'PT409' then null; end;
 select * into strict g from grades where student_id=s;
 payload:=payload||jsonb_build_object('id',g.id,'revision',g.revision,'score',71,'grade_letter','3','grade_point',3);
 perform save_grade_changes(s,2569,1,jsonb_build_array(payload));
 begin delete from grades where id=g.id; raise exception 'legacy delete'; exception when sqlstate 'PT409' then null; end;
 begin perform save_grade_changes(s,2569,1,jsonb_build_array(payload||'{"remove":true}')); raise exception 'stale delete'; exception when sqlstate 'PT409' then null; end;
 if (select count(*) from academic_history('grades',s,u,2569,1))<>2 then raise exception 'grade log'; end if;
 if not exists(select from academic_history('grades',s,u,2569,1) where previous_value->>'score' is not null and (next_value->>'score')::numeric=71) then raise exception 'diff'; end if;
 if exists(select from academic_history('grades',s,u,2569,2)) then raise exception 'term'; end if;
 perform set_config('request.jwt.claim.sub',pg_temp.qa(3)::text,true);
 if exists(select from academic_history('grades',s,u,2569,1)) or exists(select from academic_history('attendance',s,c,null,null,'2026-12-01')) then raise exception 'history leak'; end if;
 begin perform 1 from academic_changes; raise exception 'direct log'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',pg_temp.qa(1)::text,true);
 first_id:='00000000-0000-4000-8000-000000000011';
 insert into subjects(id,name,code,department_id,credits) values(first_id,'QA batch','QABATCH',pg_temp.qa(4),3);
 begin
   perform save_grade_changes(s,2569,1,jsonb_build_array((payload-'id'-'revision')||jsonb_build_object('subject_id',first_id),payload));
   raise exception 'partial grade batch';
 exception when sqlstate 'PT409' then null; end;
 if exists(select from grades where subject_id=first_id) or exists(select from academic_history('grades',s,first_id,2569,1)) then raise exception 'partial save'; end if;
 select * into strict g from grades where student_id=s;
 if g.score<>71 or (select gpa from students where id=s)<>3 then raise exception 'gpa'; end if;
 perform save_grade_changes(s,2569,1,jsonb_build_array(payload||jsonb_build_object('revision',g.revision,'remove',true)));
 if exists(select from grades where id=g.id) or (select count(*) from academic_history('grades',s,u,2569,1))<>3 then raise exception 'delete log'; end if;
 if has_function_privilege('anon','public.academic_history(text,uuid,uuid,integer,integer,date,bigint)','execute') then raise exception 'anonymous history'; end if;
end $$;
rollback;
select 'PASS revisions';
