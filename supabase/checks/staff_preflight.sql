begin read only;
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

select 'READY' as checks, (select count(*) from public.schedule_entries) periods,
 (select count(*) from public.schedule_entries e left join public.teachers t on t.id=e.teacher_id
 where t.user_id is null or e.subject_id is null) needs_linking,
 (select count(*) from public.user_roles where role='admin') website_admins;
commit;
