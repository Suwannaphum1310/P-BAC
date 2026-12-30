-- Requires 20261230_academic_integrity.sql. Deploy with the version-aware staff UI.
begin;
set local lock_timeout = '5s';
alter table public.grades add column revision uuid not null default gen_random_uuid();
alter table public.attendance add column revision uuid not null default gen_random_uuid();

-- Old clients must not silently bypass the compare-and-swap RPCs.
create function public.require_academic_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op <> 'INSERT' and current_user in ('authenticated','anon')
     and current_setting('pbac.expected_revision',true) is distinct from old.revision::text then
    raise sqlstate 'PT409' using message='academic_conflict';
  end if;
  if tg_op='DELETE' then return old; end if;
  new.revision := gen_random_uuid();
  return new;
end $$;
revoke all on function public.require_academic_revision() from public,anon,authenticated;
create trigger check_grade_revision before insert or update or delete on public.grades
 for each row execute function public.require_academic_revision();
create trigger check_attendance_revision before insert or update or delete on public.attendance
 for each row execute function public.require_academic_revision();

-- No cascading references. A deletion is itself an event. Never copy notes or contact details.
create table public.academic_changes (
  event_id bigint generated always as identity primary key,
  changed_at timestamptz not null default clock_timestamp(),
  actor uuid, actor_name text, kind text not null, operation text not null,
  record_id uuid not null, student_id uuid not null, scope_id uuid,
  school_year int, term int, class_day date,
  previous_value jsonb, next_value jsonb
);
create index academic_changes_lookup on public.academic_changes(student_id,kind,scope_id,event_id desc);
alter table public.academic_changes enable row level security;
revoke all on public.academic_changes from public,anon,authenticated;
create function public.log_academic_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  rec jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  fields text[] := case when tg_table_name='grades'
    then array['score','max_score','credits','grade_letter','grade_point','conduct','analysis']
    else array['status'] end;
  prior jsonb; following jsonb;
begin
  if tg_op <> 'INSERT' then
    select jsonb_object_agg(k,to_jsonb(old)->k) into prior from unnest(fields) k;
  end if;
  if tg_op <> 'DELETE' then
    select jsonb_object_agg(k,to_jsonb(new)->k) into following from unnest(fields) k;
  end if;
  insert into public.academic_changes(actor,actor_name,kind,operation,record_id,student_id,scope_id,
    school_year,term,class_day,previous_value,next_value)
  values(auth.uid(),(select full_name from public.profiles where user_id=auth.uid()),
    tg_table_name,tg_op,(rec->>'id')::uuid,(rec->>'student_id')::uuid,
    coalesce(rec->>'subject_id',rec->>'schedule_entry_id')::uuid,
    (rec->>'academic_year')::int,(rec->>'semester')::int,
    ((rec->>'check_in_time')::timestamptz at time zone 'Asia/Bangkok')::date,prior,following);
  return null;
end $$;
revoke all on function public.log_academic_change() from public,anon,authenticated;
create trigger audit_grades after insert or update or delete on public.grades
 for each row execute function public.log_academic_change();
create trigger audit_attendance after insert or update or delete on public.attendance
 for each row execute function public.log_academic_change();

-- Authorize against the current teaching assignment even for deleted records.
create function public.academic_history(p_kind text,p_student uuid,p_scope uuid,
  p_year int default null,p_term int default null,p_month date default null,p_before bigint default null)
returns table(event_id bigint, changed_at timestamptz, editor text, operation text, class_day date,
              previous_value jsonb, next_value jsonb)
language sql stable security definer set search_path='' as $$
  select h.event_id,h.changed_at,coalesce(nullif(h.actor_name,''),case when h.actor is null then 'ระบบ' else 'บุคลากร' end),
         h.operation,h.class_day,h.previous_value,h.next_value
  from public.academic_changes h
  where h.kind=p_kind and h.student_id=p_student and h.scope_id=p_scope
    and public.staff_can('teaching') and public.academic_visible('students',p_student)
    and ((p_kind='grades' and h.school_year=p_year and h.term=p_term
            and public.staff_class_access(p_student,p_scope,null))
      or (p_kind='attendance' and h.class_day>=p_month and h.class_day<p_month+interval '1 month'
            and public.staff_class_access(p_student,null,p_scope)))
    and (p_before is null or h.event_id<p_before)
  order by h.event_id desc limit 30
$$;

-- Insertions still use the existing unique index, including mark_unchecked_present.
create function public.edit_attendance(p_id uuid,p_entry uuid,p_revision uuid,p_status text)
returns void language plpgsql security invoker set search_path='' as $$
begin
  perform set_config('pbac.expected_revision',p_revision::text,true);
  if p_status is null then
    delete from public.attendance where id=p_id and schedule_entry_id=p_entry and revision=p_revision;
  else
    update public.attendance set status=p_status, recorded_by=auth.uid()
      where id=p_id and schedule_entry_id=p_entry and revision=p_revision;
  end if;
  if not found then raise sqlstate 'PT409' using message='academic_conflict'; end if;
  perform set_config('pbac.expected_revision','',true);
end $$;

-- One student and term per transaction. Any stale row rolls back the entire submission.
create function public.save_grade_changes(p_student uuid,p_year int,p_term int,p_changes jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare g record;
begin
  for g in select * from jsonb_to_recordset(p_changes) as x(
    id uuid, revision uuid, subject_id uuid, remove boolean, score numeric, max_score numeric,
    grade_letter text,grade_point numeric,credits numeric,conduct int,analysis int)
    order by subject_id
  loop
    perform set_config('pbac.expected_revision',g.revision::text,true);
    if g.remove then
      delete from public.grades where id=g.id and revision=g.revision and student_id=p_student
        and subject_id=g.subject_id and academic_year=p_year and semester=p_term;
    elsif g.id is null and g.revision is null then
      insert into public.grades(student_id,subject_id,academic_year,semester,score,max_score,
        grade_letter,grade_point,credits,conduct,analysis)
      values(p_student,g.subject_id,p_year,p_term,g.score,g.max_score,g.grade_letter,
        g.grade_point,g.credits,g.conduct,g.analysis);
    else
      update public.grades set score=g.score,max_score=g.max_score,grade_letter=g.grade_letter,
        grade_point=g.grade_point,credits=g.credits,conduct=g.conduct,analysis=g.analysis
      where id=g.id and revision=g.revision and student_id=p_student and subject_id=g.subject_id
        and academic_year=p_year and semester=p_term;
    end if;
    if not found then raise sqlstate 'PT409' using message='academic_conflict'; end if;
  end loop;
  perform set_config('pbac.expected_revision','',true);
exception when unique_violation then raise sqlstate 'PT409' using message='academic_conflict';
end $$;
revoke all on function public.academic_history(text,uuid,uuid,int,int,date,bigint),
  public.edit_attendance(uuid,uuid,uuid,text),public.save_grade_changes(uuid,int,int,jsonb) from public,anon;
grant execute on function public.academic_history(text,uuid,uuid,int,int,date,bigint),
  public.edit_attendance(uuid,uuid,uuid,text),public.save_grade_changes(uuid,int,int,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
