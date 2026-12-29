-- P-BAC Staff Portal. Apply once after 20261217_teacher_account_provisioning.sql.
-- Keep the legacy enum used by Auth, RLS and the account provisioning functions.
-- An existing admin manages the website only. Delegated admins remain teachers in user_roles.
begin;
set local lock_timeout = '5s';
-- Shared checks. No writes. Keep in sync with the migration.
do $preflight$
declare
  spec text;
  col text;
  rel regclass;
  fn text;
begin
  if to_regclass('public.staff_assignments') is not null or to_regnamespace('pbac_staff_rollback') is not null or exists (
    select 1 from pg_proc where pronamespace='public'::regnamespace
      and proname ~ '^(pbac_schedule_year_guard$|staff_|internal_admin_|student_results$)'
  ) then raise exception 'Staff Portal already installed or name conflict'; end if;

  foreach spec in array array[
    'public.news is_published','public.hero_slides is_published','public.academic_calendar is_published',
    'public.documents is_published','public.programs is_published','public.document_downloads id',
    'public.applications id','public.application_trash id','public.rooms id','public.departments id code name',
    'public.user_roles id user_id role','public.profiles user_id status must_change_password',
    'public.teachers id user_id','public.subjects id name code',
    'public.students id student_id first_name last_name department_id year status gpa',
    'public.grades student_id subject_id grade_letter grade_point credits academic_year semester',
    'public.attendance student_id schedule_entry_id check_in_time recorded_by',
    'public.schedule_entries id department_id teacher_id subject_id day_of_week period_start period_span teacher_name subject_name room_id room_name',
    'storage.objects bucket_id name'
  ] loop
    rel := to_regclass(split_part(spec,' ',1));
    if rel is null then raise exception 'Missing relation: %',spec; end if;
    if rel <> 'storage.objects'::regclass and not pg_has_role(current_user,
       (select relowner from pg_class where oid=rel),'USAGE') then
      raise exception 'Cannot manage relation %',rel;
    end if;
    if not (select relrowsecurity from pg_class where oid=rel) then
      raise exception 'RLS not enabled: %',rel;
    end if;
    foreach col in array (string_to_array(spec,' '))[2:] loop
      if not exists(select 1 from pg_attribute where attrelid=rel and attname=col and not attisdropped)
        then raise exception 'Missing column %.%',rel,col; end if;
    end loop;
  end loop;
  if not exists(select 1 from pg_attribute where attrelid='public.user_roles'::regclass
    and attname='id' and atttypid='uuid'::regtype and not attisdropped)
    or not exists(select 1 from pg_constraint where conrelid='public.user_roles'::regclass
      and contype in ('p','u') and conkey=array[(select attnum from pg_attribute
        where attrelid='public.user_roles'::regclass and attname='id')])
    then raise exception 'Expected unique UUID role id'; end if;
  foreach fn in array array['auth.uid()', 'public.has_role(uuid,public.app_role)',
    'public.pbac_student_from_token(uuid)','public.submit_application(jsonb)',
    'public.admin_issue_student_session(uuid)','public.admin_set_student_password(uuid,text)',
    'public.admin_student_credential_status(uuid)'] loop
    if to_regprocedure(fn) is null then raise exception 'Missing function %',fn; end if;
    if fn like 'public.admin_%' and not exists (
      select 1 from pg_proc where oid=to_regprocedure(fn) and prorettype='jsonb'::regtype and prosecdef
    ) then raise exception 'Unexpected credential function %',fn; end if;
  end loop;
  if exists(select 1 from pg_policies where schemaname in ('public','storage')
    and policyname ~ '^(staff_|teaching_records$|grade_scope$|attendance_scope$|registrar_read$|document_log_read$)')
    then raise exception 'Policy name conflict'; end if;
  if exists(select 1 from public.user_roles group by user_id having count(*)>1)
    then raise exception 'Duplicate base roles: resolve manually'; end if;
  if not exists(select 1 from public.user_roles r join public.profiles p using(user_id)
    where r.role='admin' and p.status='active' and p.must_change_password=false)
    then raise exception 'No active website administrator'; end if;
  if exists(select 1 from public.schedule_entries where day_of_week is null or
    day_of_week !~ '^(จันทร์|อังคาร|พุธ|พฤหัสบดี|ศุกร์)(::y[1-3])?$')
    then raise exception 'Unknown weekday or year: inspect schedule before installing'; end if;
  if exists(select 1 from pg_attribute where attrelid='public.schedule_entries'::regclass
    and attname='year' and not attisdropped and atttypid <> 'integer'::regtype)
    then raise exception 'Unexpected schedule year type'; end if;
  if exists(select 1 from public.schedule_entries e join public.departments d on d.id=e.department_id
    where coalesce((to_jsonb(e)->>'year')::int,1) not between 1 and 3
      or (e.day_of_week like '%::y_' and (to_jsonb(e)->>'year')::int <> substring(e.day_of_week from '::y([1-3])$')::int)
      or ((d.code like '%-HV%' or d.name like '%ปวส%') and
          (e.day_of_week like '%::y3' or (to_jsonb(e)->>'year')::int=3)))
    then raise exception 'Conflicting or invalid schedule year'; end if;
  if not has_schema_privilege(current_user,'public','CREATE') or not has_database_privilege(current_user,current_database(),'CREATE')
    then raise exception 'Use an authorized migration role'; end if;
  if not pg_has_role(current_user,(select relowner from pg_class where oid='storage.objects'::regclass),'USAGE')
     and not coalesce((nullif(current_setting('supautils.policy_grants',true),'')::jsonb->current_user) ? 'storage.objects',false)
    then raise exception 'No Storage policy grant for migration role'; end if;
  if exists(select 1 from pg_trigger where not tgisinternal and tgname in ('pbac_schedule_year_guard','staff_refresh_gpa','staff_role_guard'))
    then raise exception 'Trigger name conflict'; end if;
end $preflight$;

-- Existing plain days represent year one. Keep weekday constraints intact.
alter table public.schedule_entries add column if not exists year integer;
update public.schedule_entries set
  year=coalesce(year,substring(day_of_week from '::y([1-3])$')::int,1),
  day_of_week=regexp_replace(day_of_week,'::y[1-3]$','')
where year is null or day_of_week ~ '::y[1-3]$';
alter table public.schedule_entries alter column year set default 1,
  alter column year set not null,
  add constraint pbac_schedule_year_range check (year between 1 and 3);

-- Accept ::y2 / ::y3 from cached clients before the legacy weekday CHECK runs.
create function public.pbac_schedule_year_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.day_of_week ~ '::y[1-3]$' then
    new.year := right(new.day_of_week,1)::int;
    new.day_of_week := regexp_replace(new.day_of_week,'::y[1-3]$','');
  end if;
  if new.year=3 and exists (
    select 1 from public.departments d where d.id=new.department_id
      and (d.code like '%-HV%' or d.name like '%ปวส%')
  ) then raise check_violation using message='Invalid study year for department'; end if;
  return new;
end $$;
revoke all on function public.pbac_schedule_year_guard() from public,anon,authenticated;
create trigger pbac_schedule_year_guard before insert or update of day_of_week,year,department_id
on public.schedule_entries for each row execute function public.pbac_schedule_year_guard();

-- Keep normal row access under RLS. No changes to system roles or Storage grants.
revoke truncate, references, trigger on
  public.news,
  public.hero_slides,
  public.academic_calendar,
  public.documents,
  public.students,
  public.applications,
  public.application_trash,
  public.user_roles,
  public.programs,
  public.subjects,
  public.schedule_entries,
  public.rooms,
  public.departments,
  public.teachers,
  public.profiles,
  public.document_downloads,
  public.grades,
  public.attendance
from public,anon,authenticated;
revoke all on public.application_trash from public,anon;
grant select,insert,update,delete on public.application_trash to authenticated;

create table public.staff_assignments (
  role_id uuid primary key references public.user_roles(id) on delete cascade,
  level text not null check (level in ('teacher','admin')),
  duties text[] not null default '{}',
  changed_by uuid not null,
  changed_at timestamptz not null default now(),
  check (duties <@ array['news','slides','calendar','documents','registrar','academic','personnel']),
  check (level = 'admin' or not (duties && array['registrar','academic','personnel']))
);
alter table public.staff_assignments enable row level security;
revoke all on public.staff_assignments from public, anon, authenticated;
grant select on public.staff_assignments to authenticated;

create function public.staff_portal_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'user_id', r.user_id, 'role', r.role,
    'level', case when r.role = 'admin' then 'super_admin' else coalesce(a.level,'teacher') end,
    'duties', coalesce(a.duties,'{}'::text[])
  )
  from public.user_roles r
  join public.profiles p on p.user_id = r.user_id
  left join public.staff_assignments a on a.role_id = r.id and r.role = 'teacher'
  where r.user_id = auth.uid() and r.role in ('teacher','admin')
    and p.status = 'active' and p.must_change_password=false
    and not exists (select 1 from public.user_roles x where x.user_id = r.user_id and x.id <> r.id)
$$;

create function public.staff_can(duty text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(a->>'level' = 'super_admin' or (a->>'role' = 'teacher' and
    (duty = 'teaching' or (a->'duties') ? duty)), false)
  from (select public.staff_portal_access() as a) s
$$;

create policy "Owners read staff assignments" on public.staff_assignments for select to authenticated
  using ((select public.staff_can('owner')));

create function public.staff_set_assignment(role_id uuid, new_level text, new_duties text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.staff_can('owner') then raise insufficient_privilege; end if;
  perform 1 from public.user_roles r where r.id = $1 and r.role = 'teacher' and r.user_id <> auth.uid() for update;
  if not found then raise exception 'Target must be a staff account'; end if;
  if new_duties is null or array_position(new_duties,null) is not null then raise exception 'Invalid duties'; end if;
  insert into public.staff_assignments(role_id, level, duties, changed_by)
  values ($1, new_level, array(select distinct unnest(new_duties)), auth.uid())
  on conflict on constraint staff_assignments_pkey do update
  set level=excluded.level, duties=excluded.duties, changed_by=excluded.changed_by, changed_at=now();
end $$;

-- Reset delegated duties on role changes. Do not let an owner revoke their own access.
create function public.staff_role_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() = old.user_id and old.role = 'admin' then raise insufficient_privilege; end if;
  if tg_op = 'DELETE' then return old; end if;
  if old.role <> new.role or old.user_id <> new.user_id then
    delete from public.staff_assignments where role_id = old.id;
  end if;
  return new;
end $$;
create trigger staff_role_guard before update or delete on public.user_roles
  for each row execute function public.staff_role_guard();

-- Resolve ownership through IDs only, never through names typed in a timetable.
create function public.staff_schedule() returns setof public.schedule_entries
language sql stable security definer set search_path = '' as $$
  select e.* from public.schedule_entries e
  where (select public.staff_can('academic')) or
    ((select public.staff_can('teaching')) and e.teacher_id in
      (select t.id from public.teachers t where t.user_id = auth.uid()))
  order by e.day_of_week, e.period_start
$$;

create function public.staff_class_access(sid uuid, subject uuid, entry uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.staff_can('academic') or exists (
    select 1 from public.staff_schedule() e
    join public.students s on s.department_id = e.department_id
    where s.id = sid and s.year = e.year
      and (subject is null or e.subject_id = subject)
      and (entry is null or e.id = entry)
  )
$$;

-- Only the registrar may query full student records. Teaching screens receive a small projection.
create function public.staff_class_roster()
returns table (id uuid, student_id text, first_name text, last_name text, department_id uuid,
               year integer, status text, gpa numeric)
language sql stable security definer set search_path = '' as $$
  select s.id,s.student_id::text,s.first_name::text,s.last_name::text,s.department_id,
         s.year::int,s.status::text,s.gpa::numeric
  from public.students s where public.staff_class_access(s.id,null,null)
$$;

-- Student Portal uses its own session token, not a Supabase staff identity.
create function public.student_results(_token uuid) returns jsonb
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

revoke all on function public.student_results(uuid) from public;
grant execute on function public.student_results(uuid) to anon, authenticated;
revoke all on function public.staff_set_assignment(uuid,text,text[]), public.staff_class_roster(),
  public.staff_schedule(), public.staff_portal_access(), public.staff_role_guard() from public, anon;
grant execute on function public.staff_set_assignment(uuid,text,text[]), public.staff_class_roster(),
  public.staff_schedule(), public.staff_portal_access() to authenticated;
-- Used by policies even when the caller is anonymous. No arbitrary caller IDs.
grant execute on function public.staff_can(text), public.staff_class_access(uuid,uuid,uuid) to anon, authenticated;

-- Restrictive policies intersect existing permissive policies. An old USING (true)
-- policy cannot restore a permission. Never open anon writes through a new grant.
do $$
declare item record; cmd text; condition text; predicate text;
begin
  for item in select * from (values
    ('news','news'),('hero_slides','slides'),('academic_calendar','calendar'),
    ('documents','documents'),('students','registrar'),('applications','registrar'),
    ('application_trash','registrar'),('user_roles','owner'),
    ('programs','academic'),('subjects','academic'),('schedule_entries','academic'),
    ('rooms','academic'),('departments','academic'),('teachers','personnel')
  ) as m(tbl,duty) loop
    execute format('alter table public.%I enable row level security',item.tbl);
    foreach cmd in array array['insert','update','delete'] loop
      condition := format('(select public.staff_can(%L))',item.duty);
      if item.tbl='teachers' and cmd in ('insert','delete') then
        -- Account provisioning and removal stay with the owner.
        condition := '(select public.staff_can(''owner''))';
      elsif item.tbl='teachers' and cmd='update' then
        condition := '(' || condition || ' or (user_id = auth.uid() and public.staff_can(''teaching'')))';
      end if;
      predicate := case when cmd='insert' then 'with check ('||condition||')'
        when cmd='delete' then 'using ('||condition||')'
        else 'using ('||condition||') with check ('||condition||')' end;
      execute format('create policy %I on public.%I as restrictive for %s to public %s',
        'staff_gate_'||cmd,item.tbl,cmd,predicate);
      execute format('create policy %I on public.%I for %s to authenticated %s',
        'staff_allow_'||cmd,item.tbl,cmd,predicate);
    end loop;
  end loop;
end $$;

create policy registrar_read on public.students as restrictive for select to public
  using ((select public.staff_can('registrar')));
create policy registrar_read on public.applications as restrictive for select to public
  using ((select public.staff_can('registrar')));
-- The legacy trash stores a complete application and previously had USING (true).
create policy registrar_read on public.application_trash as restrictive for select to public
  using ((select public.staff_can('registrar')));
create policy staff_roles_read on public.user_roles as restrictive for select to public
  using (user_id = auth.uid() or (select public.staff_can('owner')));
create policy document_log_read on public.document_downloads as restrictive for select to public
  using ((select public.staff_can('documents')));
create policy staff_news_visibility on public.news as restrictive for select to public
  using (is_published or (select public.staff_can('news')));

alter table public.grades enable row level security;
alter table public.attendance enable row level security;
revoke all on public.grades, public.attendance from public, anon;
grant select, insert, update, delete on public.grades, public.attendance to authenticated;
create policy grade_scope on public.grades as restrictive for all to public
  using (subject_id is not null and public.staff_class_access(student_id, subject_id, null))
  with check (subject_id is not null and public.staff_class_access(student_id, subject_id, null));
create policy attendance_scope on public.attendance as restrictive for all to public
  using ((select public.staff_can('academic')) or (schedule_entry_id is not null and
    public.staff_class_access(student_id, null, schedule_entry_id)))
  with check ((select public.staff_can('academic')) or (schedule_entry_id is not null and
    recorded_by = auth.uid() and public.staff_class_access(student_id, null, schedule_entry_id)));
create policy teaching_records on public.grades for all to authenticated
  using ((select public.staff_can('teaching'))) with check ((select public.staff_can('teaching')));
create policy teaching_records on public.attendance for all to authenticated
  using ((select public.staff_can('teaching'))) with check ((select public.staff_can('teaching')));

-- Refresh the complete GPA, not a grade subset returned to a single teacher.
create function public.staff_refresh_gpa() returns trigger
language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  for sid in select distinct val from unnest(array[old.student_id, new.student_id]) val where val is not null order by 1 loop
    perform 1 from public.students where id=sid for update;
    with points as (
      select coalesce(g.grade_point::numeric, case upper(trim(g.grade_letter))
        when 'A+' then 4 when 'A' then 4 when 'B+' then 3.5 when 'B' then 3
        when 'C+' then 2.5 when 'C' then 2 when 'D+' then 1.5 when 'D' then 1 when 'F' then 0
        else case when trim(g.grade_letter) ~ '^(0|1|1\.5|2|2\.5|3|3\.5|4)$' then trim(g.grade_letter)::numeric end end) as pt,
        case when g.credits>0 then g.credits else 3 end as weight
      from public.grades g where g.student_id=sid
    ) update public.students set gpa=coalesce((select round(sum(pt*weight)/nullif(sum(weight),0),2)
        from points where pt is not null),0) where id=sid;
  end loop;
  return null;
end $$;
create trigger staff_refresh_gpa after insert or update or delete on public.grades
  for each row execute function public.staff_refresh_gpa();

-- Constrain the existing SECURITY DEFINER credential functions without duplicating
-- their password/session implementation. The inner functions remain owner-only.
do $$
declare item record;
begin
  for item in select * from (values
    ('admin_issue_student_session','uuid','_student_db_id uuid','$1'),
    ('admin_set_student_password','uuid,text','_student_db_id uuid, _new_password text','$1,$2'),
    ('admin_student_credential_status','uuid','_student_db_id uuid','$1')
  ) as f(fn,types,args,params) loop
    execute format('alter function public.%I(%s) rename to %I',item.fn,item.types,'internal_'||item.fn);
    execute format('revoke all on function public.%I(%s) from public, anon, authenticated','internal_'||item.fn,item.types);
    execute format($func$
      create function public.%I(%s) returns jsonb language plpgsql security definer set search_path = ''
      as $body$
      begin
        if not public.staff_can('registrar') then raise insufficient_privilege; end if;
        return public.%I(%s);
      end $body$
    $func$,item.fn,item.args,'internal_'||item.fn,item.params);
    execute format('revoke all on function public.%I(%s) from public, anon',item.fn,item.types);
    execute format('grant execute on function public.%I(%s) to authenticated',item.fn,item.types);
  end loop;
end $$;

create policy staff_calendar_visibility on public.academic_calendar as restrictive for select
  using (is_published or (select public.staff_can('calendar')));
create policy staff_slides_visibility on public.hero_slides as restrictive for select
  using (is_published or (select public.staff_can('slides')));
create policy staff_document_visibility on public.documents as restrictive for select
  using (is_published or (select public.staff_can('documents')));
create policy staff_program_visibility on public.programs as restrictive for select
  using (is_published or (select public.staff_can('academic')));

-- Keep public reads and the existing private application upload flow unchanged.
-- Do not grant read, overwrite, or deletion rights to applicants.
create policy staff_read_private on storage.objects as restrictive for select
  using (bucket_id <> 'application-documents' or (select public.staff_can('registrar')));
create function public.staff_media_write(bucket text, path text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select case
    when bucket = 'application-documents' then public.staff_can('registrar')
    when bucket <> 'applications' then true
    when split_part(path,'/',1) = 'news' then public.staff_can('news')
    when split_part(path,'/',1) = 'hero' then public.staff_can('slides')
    when split_part(path,'/',1) = 'documents' then public.staff_can('documents')
    when split_part(path,'/',1) = 'committees' then public.staff_can('personnel')
    when split_part(path,'/',1) = 'avatars' then starts_with(path, 'avatars/teachers/' || auth.uid()::text || '_')
      or starts_with(path, 'avatars/students/' || auth.uid()::text || '_')
    else public.staff_can('owner')
  end
$$;
create policy staff_upload_scope on storage.objects as restrictive for insert
  with check (bucket_id='application-documents' or public.staff_media_write(bucket_id,name));
create policy staff_update_scope on storage.objects as restrictive for update
  using (public.staff_media_write(bucket_id,name)) with check (public.staff_media_write(bucket_id,name));
create policy staff_delete_scope on storage.objects as restrictive for delete
  using (public.staff_media_write(bucket_id,name));

revoke all on function public.staff_refresh_gpa() from public, anon, authenticated;
-- Restore a whole department version atomically, preserving attendance references.
create function public.staff_restore_schedule(dept uuid, entries jsonb)
returns setof public.schedule_entries language plpgsql security invoker set search_path='' as $$
begin
  if not public.staff_can('academic') then raise insufficient_privilege; end if;
  if entries is null or jsonb_typeof(entries)<>'array' or jsonb_array_length(entries)=0 then
    raise exception 'Empty schedule';
  end if;
  perform 1 from public.departments where id=dept for update;
  if not found then raise exception 'Department not found'; end if;
  perform 1 from public.schedule_entries where department_id=dept for update;
  if exists(select 1 from public.attendance a join public.schedule_entries e
    on e.id=a.schedule_entry_id where e.department_id=dept) then
    raise exception 'ตารางนี้มีประวัติเช็คชื่อแล้ว กรุณาแก้คาบเดิมแทนการแทนที่ทั้งตาราง';
  end if;
  delete from public.schedule_entries where department_id=dept;
  return query
    insert into public.schedule_entries(department_id,day_of_week,year,period_start,period_span,
      subject_id,subject_name,teacher_id,teacher_name,room_id,room_name)
    select dept,x.day_of_week,x.year,x.period_start,x.period_span,x.subject_id,x.subject_name,
      x.teacher_id,x.teacher_name,x.room_id,x.room_name
    from jsonb_populate_recordset(null::public.schedule_entries,entries) x
    returning *;
end $$;
revoke all on function public.staff_restore_schedule(uuid,jsonb) from public,anon;
grant execute on function public.staff_restore_schedule(uuid,jsonb) to authenticated;

-- Run inside the installation transaction and independently in the read-only postflight.
do $verify$
declare
  tab text;
  client text;
  relation regclass;
begin
  foreach tab in array array[
    'news','hero_slides','academic_calendar','documents','students','applications','application_trash','user_roles','programs','subjects','schedule_entries','rooms','departments','teachers','profiles','document_downloads','grades','attendance','staff_assignments'
  ] loop
    relation := ('public.'||tab)::regclass;
    if not (select relrowsecurity from pg_class where oid=relation) then
      raise exception 'RLS disabled: %',tab;
    end if;
    foreach client in array array['anon','authenticated'] loop
      if has_table_privilege(client,relation,'TRUNCATE,TRIGGER,REFERENCES') then
        raise exception 'Unexpected table privileges for % on %',client,tab;
      end if;
    end loop;
  end loop;
  foreach tab in array array['grades','attendance','application_trash','staff_assignments'] loop
    if has_table_privilege('anon','public.'||tab,'SELECT,INSERT,UPDATE,DELETE') then
      raise exception 'Unexpected anonymous access to %',tab;
    end if;
  end loop;
  if has_table_privilege('authenticated','public.staff_assignments','INSERT,UPDATE,DELETE')
     or has_function_privilege('anon','public.staff_set_assignment(uuid,text,text[])','EXECUTE')
     or not has_function_privilege('authenticated','public.staff_portal_access()','EXECUTE')
     or not has_function_privilege('anon','public.student_results(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.internal_admin_issue_student_session(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.internal_admin_set_student_password(uuid,text)','EXECUTE')
     or has_function_privilege('authenticated','public.internal_admin_student_credential_status(uuid)','EXECUTE')
    then raise exception 'Unexpected Staff Portal privileges'; end if;
  if exists(select 1 from public.schedule_entries where year is null or year not between 1 and 3
    or day_of_week like '%::y%') then raise exception 'Invalid schedule rows'; end if;
  if (select count(*) from pg_policies where schemaname='public' and permissive='RESTRICTIVE'
      and policyname in ('staff_gate_insert','staff_gate_update','staff_gate_delete')
      and tablename in ('news','hero_slides','academic_calendar','documents','students','applications','application_trash','user_roles','programs','subjects','schedule_entries','rooms','departments','teachers')) <> 42
    or (select count(*) from pg_policies where schemaname='storage' and tablename='objects'
      and permissive='RESTRICTIVE' and policyname in ('staff_read_private','staff_upload_scope','staff_update_scope','staff_delete_scope')) <> 4
    then raise exception 'Incomplete access policies'; end if;
end $verify$;
notify pgrst, 'reload schema';
commit;
