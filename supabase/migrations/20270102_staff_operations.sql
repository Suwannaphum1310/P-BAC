-- Requires the staff, academic, revision and student recovery migrations.
begin;
set local lock_timeout = '5s';

-- Roster preview never returns any matching account or personal information.
create function public.roster_check(kind text, entries jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if kind is null or kind not in ('teacher','student') or
     public.staff_can(case when kind='teacher' then 'owner' else 'registrar' end) is not true
    then raise insufficient_privilege; end if;
  if entries is null or jsonb_typeof(entries)<>'array' or jsonb_array_length(entries) not between 1 and 100
      or octet_length(entries::text)>120000 then raise exception 'Invalid roster'; end if;
  with raw as (
    select i, btrim(v->>'code') code, btrim(v->>'first') first_name,
      btrim(v->>'last') last_name, lower(nullif(btrim(v->>'email'),'')) mail,
      v->>'year' yr, v->>'department' dept
    from jsonb_array_elements(entries) with ordinality as x(v,i)
  ), checked as (
    select r.i, case
      when coalesce(r.code,'') !~ '^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,39}$' then 'ตรวจสอบรหัส'
      when coalesce(length(r.first_name),0) not between 1 and 100
        or coalesce(length(r.last_name),0) not between 1 and 100 then 'ระบุชื่อและนามสกุล'
      when count(*) over(partition by lower(r.code))>1 then 'รหัสซ้ำในไฟล์'
      when kind='student' and exists(select from public.students s where lower(btrim(s.student_id))=lower(r.code))
        then 'รหัสนักศึกษามีอยู่แล้ว'
      when kind='teacher' and exists(select from public.teachers t where lower(btrim(t.employee_code))=lower(r.code))
        then 'รหัสบุคลากรมีอยู่แล้ว'
      when d.id is null then 'ไม่พบสาขา'
      when kind='student' and (coalesce(yr,'') !~ '^[123]$' or
        (yr='3' and (d.code like '%-HV%' or d.name like '%ปวส%'))) then 'ชั้นปีไม่ตรงกับระดับ'
      when kind='teacher' and mail is null then 'ต้องระบุอีเมลครู'
      when length(mail)>254 or mail !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then 'ตรวจรูปแบบอีเมล'
      when mail is not null and count(*) over(partition by mail)>1 then 'อีเมลซ้ำในไฟล์'
      when mail is not null and (
        (kind='teacher' and public.public_identifier_role(mail)='student')
        or exists(select from public.students s where lower(btrim(s.email))=mail)
        or exists(select from public.teachers t where lower(btrim(t.email))=mail)
        or exists(select from auth.users u where lower(u.email)=mail)
      ) then 'อีเมลถูกใช้แล้ว'
    end problem
    from raw r left join public.departments d on d.id::text=r.dept
  )
  select jsonb_agg(problem order by i) into result from checked;
  return result;
end $$;

create function public.import_students(entries jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  result jsonb := '[]'; v jsonb; sid uuid; pass text; problems jsonb;
begin
  if public.staff_can('registrar') is not true then raise insufficient_privilege; end if;
  -- Recheck after serialization. A failed row rolls back the entire batch.
  perform pg_advisory_xact_lock(7010201);
  problems := public.roster_check('student',entries);
  if exists(select from jsonb_array_elements_text(problems) e where e.value is not null)
    then return jsonb_build_object('errors',problems); end if;
  for v in select value from jsonb_array_elements(entries) loop
    insert into public.students(student_id,first_name,last_name,email,department_id,year,education_level,status,gpa)
      select btrim(v->>'code'),btrim(v->>'first'),btrim(v->>'last'),lower(nullif(btrim(v->>'email'),'')),
        d.id,(v->>'year')::int,
        (case when d.code like '%-HV%' or d.name like '%ปวส%' then 'ปวส. ' else 'ปวช. ' end)||(v->>'year'),'active',0
      from public.departments d where d.id=(v->>'department')::uuid returning id into strict sid;
    pass := encode(extensions.gen_random_bytes(10),'hex');
    insert into public.student_credentials(student_db_id,password_hash,must_change_password)
      values(sid,public.pbac_hash_password(pass),true);
    result := result || jsonb_build_array(jsonb_build_object('code',btrim(v->>'code'),'password',pass));
  end loop;
  return jsonb_build_object('created',result);
end $$;

-- Only staff-assisted sessions have a reference. Logs survive account removal and never store tokens.
create table public.student_access_log(
  id uuid primary key default gen_random_uuid(),
  actor uuid not null, actor_name text, student uuid not null, student_code text not null,
  reason text not null check(length(reason) between 8 and 300),
  opened_at timestamptz not null default clock_timestamp(), expires_at timestamptz not null,
  ended_at timestamptz
);
create index student_access_recent on public.student_access_log(student,opened_at desc);
alter table public.student_access_log enable row level security;
revoke all on public.student_access_log from public,anon,authenticated;
alter table public.student_sessions add column support_access_id uuid references public.student_access_log(id);

drop function public.admin_issue_student_session(uuid);
create function public.admin_issue_student_session(_student_db_id uuid,_reason text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare event_id uuid; ticket uuid; until_at timestamptz; s public.students;
begin
  if auth.uid() is null or public.staff_can('registrar') is not true then raise insufficient_privilege; end if;
  _reason:=regexp_replace(coalesce(_reason,''),'[[:space:]]+',' ','g');
  if length(btrim(_reason)) not between 8 and 300 then raise exception 'Invalid reason'; end if;
  select * into s from public.students where id=_student_db_id and status='active' for share;
  if not found or not public.academic_visible('students',s.id) then raise insufficient_privilege; end if;
  until_at := clock_timestamp()+interval '10 minutes';
  insert into public.student_access_log(actor,actor_name,student,student_code,reason,expires_at)
    select auth.uid(),p.full_name,s.id,s.student_id,btrim(_reason),until_at
    from public.profiles p where p.user_id=auth.uid() returning id into strict event_id;
  insert into public.student_sessions(student_db_id,expires_at,support_access_id)
    values(s.id,until_at,event_id) returning token into ticket;
  return jsonb_build_object('ok',true,'token',ticket,'expires_at',until_at);
end $$;

create function public.close_support_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.student_access_log set ended_at=least(clock_timestamp(),expires_at)
    where id=old.support_access_id and ended_at is null;
  return null;
end $$;
revoke all on function public.close_support_access() from public,anon,authenticated;
create trigger support_end after update of revoked on public.student_sessions
  for each row when(old.support_access_id is not null and new.revoked) execute function public.close_support_access();
create trigger support_deleted after delete on public.student_sessions
  for each row when(old.support_access_id is not null) execute function public.close_support_access();

create function public.student_access_history(target uuid, page_no int default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if public.staff_can('registrar') is not true or (target is null and public.staff_can('owner') is not true)
    then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(logs) order by opened_at desc,id desc) from (
    select * from public.student_access_log where target is null or student=target
    order by opened_at desc,id desc limit 21 offset greatest(page_no,0)::bigint*20
  ) logs),'[]'::jsonb);
end $$;

-- An assisted session loses access if the issuer loses their registrar role.
create or replace function public.pbac_student_from_token(_token uuid)
returns public.students language sql stable security definer set search_path='' as $$
  select s.* from public.student_sessions ss join public.students s on s.id=ss.student_db_id
  where ss.token=_token and not ss.revoked and ss.expires_at>now()
    and (ss.support_access_id is null or (s.status='active' and public.academic_visible('students',s.id)
      and exists (
        select from public.student_access_log l join public.profiles p on p.user_id=l.actor
        join public.user_roles r on r.user_id=l.actor
        left join public.staff_assignments a on a.role_id=r.id
        where l.id=ss.support_access_id and l.student=s.id and l.ended_at is null and l.expires_at>now()
          and p.status='active' and p.must_change_password=false
          and not exists(select from public.user_roles other where other.user_id=l.actor and other.id<>r.id)
          and (r.role='admin' or (r.role='teacher' and 'registrar'=any(a.duties)))
      )))
  limit 1;
$$;

-- Preserve regular student RPCs, but prevent assisted sessions from writing even via direct RPC.
alter function public.student_update_profile(uuid,jsonb) rename to normal_student_update_profile;
alter function public.student_change_password(uuid,text,text) rename to normal_student_change_password;
revoke all on function public.normal_student_update_profile(uuid,jsonb),
  public.normal_student_change_password(uuid,text,text) from public,anon,authenticated;
create function public.student_update_profile(_token uuid,_patch jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if exists(select from public.student_sessions where token=_token and support_access_id is not null)
    then raise insufficient_privilege; end if;
  return public.normal_student_update_profile(_token,_patch);
end $$;
create function public.student_change_password(_token uuid,_old_password text,_new_password text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if exists(select from public.student_sessions where token=_token and support_access_id is not null)
    then raise insufficient_privilege; end if;
  return public.normal_student_change_password(_token,_old_password,_new_password);
end $$;
revoke all on function public.student_update_profile(uuid,jsonb),public.student_change_password(uuid,text,text) from public;
grant execute on function public.student_update_profile(uuid,jsonb),public.student_change_password(uuid,text,text) to anon,authenticated;

-- Drafts use the existing overlap constraints. current_schedule_only hides them from normal clients.
create table public.published_terms(term integer primary key, opened_at timestamptz default now(), opened_by uuid);
alter table public.published_terms enable row level security;
revoke all on public.published_terms from public,anon,authenticated;
insert into public.published_terms(term)
  select distinct term_key from public.schedule_entries union select public.active_schedule_term();

create function public.term_readiness(target integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare report jsonb; current_key int;
begin
  if public.staff_can('academic') is not true then raise insufficient_privilege; end if;
  if target is null or (target<>0 and (target not between 25001 and 29993 or target%10 not between 1 and 3))
    then raise exception 'Invalid term'; end if;
  current_key := public.active_schedule_term();
  with pupils as (
    select s.id,s.year,s.department_id,d.name,d.code,c.student_db_id,
      (s.email is null or btrim(s.email)='') no_email
    from public.students s left join public.departments d on d.id=s.department_id
    left join public.student_credentials c on c.student_db_id=s.id
    where s.status='active' and public.academic_visible('students',s.id)
  ), staff as (
    select t.id,p.must_change_password from public.teachers t join public.profiles p on p.user_id=t.user_id
      join public.user_roles r on r.user_id=t.user_id and r.role in ('teacher','admin')
      where t.is_active and t.status='active' and p.status='active'
      and not exists(select from public.user_roles other where other.user_id=r.user_id and other.id<>r.id)
  ), lessons as (
    select e.id,e.department_id,d.name as department,e.year,e.day_of_week,e.period_start,e.period_span,
      b.name as subject,t.name as teacher,r.name as room,
      (st.id is null or b.id is null or not public.academic_visible('subjects',b.id)
       or e.year is null or e.year>case when d.code like '%-HV%' or d.name like '%ปวส%' then 2 else 3 end
       or d.id is null or e.period_start+e.period_span>10) invalid
    from public.schedule_entries e left join public.departments d on d.id=e.department_id
      left join public.subjects b on b.id=e.subject_id left join public.teachers t on t.id=e.teacher_id
      left join staff st on st.id=t.id left join public.rooms r on r.id=e.room_id
    where e.term_key=target
  ), missing as (
    select p.name,p.year,count(*) pupils from pupils p where not exists(
      select from lessons e where e.department_id=p.department_id and e.year=p.year and not e.invalid)
      group by p.name,p.year
  )
  select jsonb_build_object(
    'active',current_key,'target',target,
    'wrongGroups',(select count(*) from pupils where department_id is null or year is null or
       year not between 1 and case when code like '%-HV%' or name like '%ปวส%' then 2 else 3 end),
    'draft',target>current_key and not exists(select from public.published_terms where term=target),
    'students',(select count(*) from pupils),
    'noCredentials',(select count(*) from pupils where student_db_id is null),
    'noEmail',(select count(*) from pupils where no_email),
    'teachers',(select count(*) from staff),
    'pendingTeachers',(select count(*) from staff where must_change_password),
    'subjects',(select count(*) from public.subjects where public.academic_visible('subjects',id)),
    'rooms',(select count(*) from public.rooms),
    'registrars',(select count(*) from public.staff_assignments a join public.user_roles r on r.id=a.role_id
      join public.profiles p on p.user_id=r.user_id where 'registrar'=any(a.duties) and p.status='active' and p.must_change_password=false),
    'missing',coalesce((select jsonb_agg(m order by m.name,m.year) from missing m),'[]'),
    'invalid',(select count(*) from lessons where invalid),
    'noRoom',(select count(*) from lessons where room is null),
    'lessons',coalesce((select jsonb_agg(l order by l.department,l.year,l.day_of_week,l.period_start,l.id) from lessons l),'[]')
  ) into report;
  report := report || jsonb_build_object('ready',
    (report->>'students')::int>0 and (report->>'wrongGroups')::int=0 and (report->>'noCredentials')::int=0
    and (report->>'invalid')::int=0 and jsonb_array_length(report->'missing')=0
    and jsonb_array_length(report->'lessons')>0);
  return report || jsonb_build_object('version',md5(report::text));
end $$;

create function public.edit_term_draft(target int, entry jsonb, remove_id uuid default null)
returns void language plpgsql security definer set search_path='' as $$
declare current_key int;
begin
  if public.staff_can('academic') is not true then raise insufficient_privilege; end if;
  select term into strict current_key from public.schedule_term for update;
  if target is null or target<=current_key or target not between 25001 and 29993 or target%10 not between 1 and 3
    or exists(select from public.published_terms where term=target) then raise exception 'ไม่ใช่ภาคเรียนฉบับร่าง'; end if;
  if remove_id is not null then
    delete from public.schedule_entries where id=remove_id and term_key=target;
  else
    insert into public.schedule_entries(term_key,department_id,year,day_of_week,period_start,period_span,
      subject_id,subject_name,teacher_id,teacher_name,room_id,room_name)
    select target,d.id,(entry->>'year')::int,entry->>'day_of_week',(entry->>'period_start')::int,
      (entry->>'period_span')::int,b.id,b.name,t.id,t.name,r.id,r.name
    from public.departments d cross join public.subjects b cross join public.teachers t
      left join public.rooms r on r.id=(entry->>'room_id')::uuid
    where d.id=(entry->>'department_id')::uuid and b.id=(entry->>'subject_id')::uuid
      and t.id=(entry->>'teacher_id')::uuid and t.is_active and t.status='active'
      and (entry->>'year')::int between 1 and case when d.code like '%-HV%' or d.name like '%ปวส%' then 2 else 3 end
      and (entry->>'room_id' is null or r.id is not null);
  end if;
  if not found then raise exception 'ตรวจสอบข้อมูลคาบเรียนอีกครั้ง'; end if;
end $$;

-- Replace the unchecked two-argument switch; require the exact preview just confirmed.
drop function public.switch_schedule_term(integer,integer);
create function public.switch_schedule_term(expected int,target int,preview_version text)
returns void language plpgsql security definer set search_path='' as $$
declare report jsonb;
begin
  if public.staff_can('academic') is not true then raise insufficient_privilege; end if;
  perform 1 from public.schedule_term where term=expected for update;
  if not found or target=expected then raise exception 'กรุณาตรวจสอบภาคเรียนปัจจุบันอีกครั้ง'; end if;
  report := public.term_readiness(target);
  if preview_version is distinct from report->>'version' or not (report->>'ready')::boolean
    then raise exception 'ข้อมูลเปลี่ยนหรือยังไม่ครบ กรุณาตรวจใหม่'; end if;
  insert into public.published_terms(term,opened_by) values(target,auth.uid()) on conflict do nothing;
  update public.schedule_term set term=target where term=expected;
end $$;

revoke all on function public.roster_check(text,jsonb),public.import_students(jsonb),
  public.admin_issue_student_session(uuid,text),public.student_access_history(uuid,int),
  public.term_readiness(int),public.edit_term_draft(int,jsonb,uuid),public.switch_schedule_term(int,int,text)
  from public,anon;
grant execute on function public.roster_check(text,jsonb),public.import_students(jsonb),
  public.admin_issue_student_session(uuid,text),public.student_access_history(uuid,int),
  public.term_readiness(int),public.edit_term_draft(int,jsonb,uuid),public.switch_schedule_term(int,int,text)
  to authenticated;
commit;
