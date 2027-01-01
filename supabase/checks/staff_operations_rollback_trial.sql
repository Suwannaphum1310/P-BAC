-- psql only. Start with a fresh local clone of the recovery release.
-- Commits fixtures and DDL. Destroy this disposable database afterwards.
\set ON_ERROR_STOP on
do $guard$
begin
 if current_database() !~ '^pbac_trial_[a-z0-9_]+$' or current_user <> 'supabase_admin'
   or inet_server_addr() is not null or to_regclass('public.published_terms') is not null
 then raise exception 'Expected an unused local pbac_trial_* database on a Unix socket'; end if;
end $guard$;
set plpgsql.check_asserts=on;
set role postgres;
\ir ../migrations/20270102_staff_operations.sql
\ir staff_operations_postflight.sql
reset role;
create temporary table verify_ops (
  actor uuid, pupil uuid, teacher uuid, term_key int, active_id uuid, draft_id uuid,
  normal_ticket uuid, support_ticket uuid, archive_name text
);
begin;
do $seed$
declare
  owner_id uuid:=gen_random_uuid(); section uuid:=gen_random_uuid(); course uuid:=gen_random_uuid();
  tid uuid:=gen_random_uuid(); sid uuid; ticket uuid; normal uuid; term_key int:=29991;
  created jsonb; lesson jsonb; grp record; slot int:=0; draft uuid; live uuid; ver text;
begin
  assert public.active_schedule_term()<term_key;
  insert into auth.users(id,email,raw_user_meta_data) values(owner_id,'qa-ops-rollback@example.invalid','{}');
  insert into public.profiles(user_id,status,must_change_password,full_name) values(owner_id,'active',false,'QA Admin')
    on conflict(user_id) do update set status='active',must_change_password=false;
  delete from public.user_roles where user_id=owner_id;
  insert into public.user_roles(user_id,role) values(owner_id,'admin');
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  insert into public.departments(id,code,name) values(section,'QAR10','QA ops rollback');
  insert into public.teachers(id,user_id,employee_code,name,email,department_id)
    values(tid,owner_id,'QA-R10','QA registrar','qa-ops-rollback@example.invalid',section);
  insert into public.subjects(id,code,name,department_id) values(course,'QA-R10','QA ops rollback',section);
  created:=public.import_students(jsonb_build_array(jsonb_build_object(
    'code','000QAR10','first','Test','last','Rollback','department',section,'year','1','email','')));
  assert jsonb_array_length(created->'created')=1;
  select id into strict sid from public.students where student_id='000QAR10';
  normal:=(public.student_login('000QAR10',created#>>'{created,0,password}')->>'token')::uuid;
  assert normal is not null;
  perform public.student_logout((public.admin_issue_student_session(sid,'QA completed access')->>'token')::uuid);
  ticket:=(public.admin_issue_student_session(sid,'QA unfinished access')->>'token')::uuid;
  assert public.student_profile(ticket)->>'ok'='true';
  lesson:=jsonb_build_object('teacher_id',tid,'subject_id',course,'department_id',section,'year',1,
    'day_of_week','จันทร์','period_start',1,'period_span',1);
  for grp in select distinct s.department_id,s.year from public.students s
    where s.status='active' and public.academic_visible('students',s.id)
  loop
    perform public.edit_term_draft(term_key,lesson||jsonb_build_object('department_id',grp.department_id,
      'year',grp.year,'period_start',1+slot%9,
      'day_of_week',(array['จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์'])[1+slot/9]));
    slot:=slot+1;
  end loop;
  ver:=public.term_readiness(term_key)->>'version';
  perform public.switch_schedule_term(public.active_schedule_term(),term_key,ver);
  live:=(public.term_readiness(term_key)#>>'{lessons,0,id}')::uuid;
  perform public.edit_term_draft(term_key+1,lesson);
  draft:=(public.term_readiness(term_key+1)#>>'{lessons,0,id}')::uuid;
  assert draft is not null and live is not null;
  insert into verify_ops values(owner_id,sid,tid,term_key,live,draft,normal,ticket,
    'pbac_ops_history_'||'public.student_access_log'::regclass::oid::text);
end $seed$;
commit;
create temp table expected_credentials as select c.* from public.student_credentials c;
create temp table expected_lessons as select * from public.schedule_entries;
create temp table expected_terms as select * from public.published_terms;
create temp table expected_sessions as select token,student_db_id,created_at,expires_at,revoked
  from public.student_sessions where support_access_id is null;
set role postgres;
\ir staff_operations_rollback_preflight.sql
\ir ../rollback/staff_operations_to_student_recovery.sql
\ir staff_operations_rollback_postflight.sql
\ir staff_operations_preflight.sql
reset role;
do $check$
declare f verify_ops; ok boolean;old_ticket uuid;
begin
  select * into strict f from verify_ops;
  assert exists(select from public.teachers where id=f.teacher and user_id=f.actor);
  assert exists(select from public.students where id=f.pupil and student_id='000QAR10');
  assert not exists(table expected_credentials except table public.student_credentials);
  assert not exists(table public.student_credentials except table expected_credentials);
  assert not exists(table expected_sessions except select token,student_db_id,created_at,expires_at,revoked from public.student_sessions);
  assert public.student_profile(f.normal_ticket)->>'ok'='true';
  assert public.student_profile(f.support_ticket)->>'ok'='false';
  assert exists(select from public.student_credentials where student_db_id=f.pupil);
  assert public.active_schedule_term()=f.term_key;
  assert exists(select from public.schedule_entries where id=f.active_id);
  assert not exists(select from public.schedule_entries where id=f.draft_id);
  assert not has_schema_privilege('anon',f.archive_name,'USAGE');
  assert not has_schema_privilege('authenticated',f.archive_name,'USAGE');
  execute format('select count(*)=2 and bool_and(ended_at is not null and actor=$1)
    from %I.student_access_log where student=$2',f.archive_name) into ok using f.actor,f.pupil;
  assert ok;
  execute format('select not exists(table expected_terms except table %I.published_terms)',f.archive_name) into ok;
  assert ok;
  execute format('select not exists(table expected_lessons except
    (table public.schedule_entries union all table %I.draft_schedule))',f.archive_name) into ok;
  assert ok;
  perform set_config('request.jwt.claim.sub',f.actor::text,true);
  old_ticket:=(public.admin_issue_student_session(f.pupil)->>'token')::uuid;
  assert public.student_profile(old_ticket)->>'ok'='true';
  perform public.student_logout(old_ticket);
  assert public.student_update_profile(f.normal_ticket,'{"first_name":"QA Updated"}')->>'ok'='true';
  perform public.switch_schedule_term(f.term_key,0);
  assert public.active_schedule_term()=0;
  perform public.switch_schedule_term(0,f.term_key);
  raise notice 'Preservation, assisted token revocation, archive and recovery APIs passed';
end $check$;
set role postgres;
\ir ../migrations/20270102_staff_operations.sql
\ir staff_operations_postflight.sql
reset role;
do $again$
declare f verify_ops;
begin
 select * into strict f from verify_ops;
 assert public.active_schedule_term()=f.term_key;
 assert public.student_profile(f.normal_ticket)->>'ok'='true';
 assert public.student_profile(f.support_ticket)->>'ok'='false';
 assert not exists(select from public.schedule_entries where id=f.draft_id);
 assert to_regnamespace(f.archive_name) is not null;
 raise notice 'Reinstallation preserves active term, archive and revocation';
end $again$;
