-- Apply after 20270102_staff_operations. Deploy create-teacher after this migration.
begin;
set local lock_timeout='3s';

-- Keep the existing workbook validator and its student permissions intact.
do $patch$
declare src text:=pg_get_functiondef('public.roster_check(text,jsonb)'::regprocedure);
begin
  if strpos(src, $$when kind='teacher' then 'owner'$$)=0 then raise exception 'Unexpected roster validator'; end if;
  execute replace(src, $$when kind='teacher' then 'owner'$$, $$when kind='teacher' then 'personnel'$$);
end $patch$;

create table public.teacher_account_events (
  event_id uuid primary key default gen_random_uuid(),
  actor uuid not null, target uuid not null,
  actor_name text not null, target_name text not null,
  operation text not null check(operation in ('create','import','reset_password','suspend','activate')),
  outcome text not null check(outcome in ('pending','success','failed')),
  previous_change_required boolean,
  occurred_at timestamptz not null default clock_timestamp(),
  check(outcome <> 'pending' or operation='reset_password')
);
create index teacher_events_recent on public.teacher_account_events(occurred_at desc);
create unique index one_pending_teacher_reset on public.teacher_account_events(target) where outcome='pending';
alter table public.teacher_account_events enable row level security;
revoke all on public.teacher_account_events from public,anon,authenticated,service_role;

create function public.personnel_teacher(uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select (select count(*)=1 and bool_and(r.role='teacher' and coalesce(a.level,'teacher')='teacher')
    from public.user_roles r left join public.staff_assignments a on a.role_id=r.id where r.user_id=uid)
$$;
revoke all on function public.personnel_teacher(uuid) from public,anon,authenticated;

-- Directory editing must not provide another path to alter protected accounts.
create function public.guard_personnel_directory() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is not null and not public.staff_can('owner') and old.user_id is not null then
    if new.user_id is distinct from old.user_id or new.email is distinct from old.email
       or new.status is distinct from old.status
       or (old.user_id<>auth.uid() and not public.personnel_teacher(old.user_id))
      then raise insufficient_privilege; end if;
  end if;
  return new;
end $$;
revoke all on function public.guard_personnel_directory() from public,anon,authenticated;
create trigger protect_directory_account before update on public.teachers
  for each row execute function public.guard_personnel_directory();

-- One small projection, no Auth identities or password material.
create function public.personnel_directory() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if public.staff_can('personnel') is not true then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'code',t.employee_code,
    'status',p.status,'must_change',p.must_change_password) order by t.name)
    from public.teachers t join public.profiles p on p.user_id=t.user_id
    where t.user_id<>auth.uid() and public.personnel_teacher(t.user_id)), '[]');
end $$;
create function public.teacher_account_history(page_no integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if public.staff_can('personnel') is not true then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(events) order by occurred_at desc,event_id desc) from (
    select event_id,actor_name,target_name,operation,outcome,occurred_at
    from public.teacher_account_events where actor=auth.uid() or public.staff_can('owner')
    order by occurred_at desc,event_id desc limit 21 offset greatest(0,page_no)::bigint*20
  ) events),'[]');
end $$;
revoke all on function public.personnel_directory(),public.teacher_account_history(integer) from public,anon;
grant execute on function public.personnel_directory(),public.teacher_account_history(integer) to authenticated;

-- Only the verified Edge Function supplies the caller ID. Check again under row locks.
create function public.manage_teacher_account(caller uuid, op text, target_user uuid, teacher_id uuid, details jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  owner_access boolean; actor_label text; target_label text; target_status text; was_required boolean;
  saved public.teachers; event uuid; staff_code text; mail text; new_status text;
begin
  if caller is null or target_user is null or caller=target_user or op is null
     or op not in ('create','import','reset_password','suspend','activate') then raise insufficient_privilege; end if;
  perform 1 from public.user_roles where user_id in (caller,target_user) order by id for update;
  perform 1 from public.staff_assignments where role_id in
    (select id from public.user_roles where user_id in(caller,target_user)) order by role_id for update;
  select r.role='admin',coalesce(p.full_name,'Staff') into owner_access,actor_label
  from public.profiles p join public.user_roles r on r.user_id=p.user_id
  where p.user_id=caller and p.status='active' and not p.must_change_password
    and not exists(select from public.user_roles x where x.user_id=caller and x.id<>r.id)
    and (r.role='admin' or (r.role='teacher' and exists(select from public.staff_assignments a
      where a.role_id=r.id and a.level='admin' and 'personnel'=any(a.duties)))) for update of p;
  if not found then raise insufficient_privilege; end if;
  if not owner_access and (op='activate' or (op in ('create','import') and teacher_id is not null))
    then raise insufficient_privilege; end if;

  if op in ('create','import') then
    mail:=lower(btrim(details->>'email'));
    staff_code:=nullif(btrim(details->>'employee_code'),'');
    target_label:=nullif(btrim(details->>'name'),'');
    if target_label is null or not exists(select from auth.users u where u.id=target_user and lower(u.email)=mail
       and u.created_at>now()-interval '5 minutes' and u.last_sign_in_at is null)
       or exists(select from public.user_roles where user_id=target_user)
       or exists(select from public.students where lower(email)=mail)
       then raise insufficient_privilege; end if;
    perform pg_advisory_xact_lock(7010301);
    if exists(select from public.teachers t where t.id is distinct from teacher_id
      and (lower(t.email)=mail or lower(t.employee_code)=lower(staff_code)))
      then raise exception 'Duplicate account'; end if;
    update public.profiles set full_name=target_label,phone=details->>'phone',position=details->>'position',
      must_change_password=true,status='active' where user_id=target_user and lower(email)=mail;
    if not found then raise exception 'Missing new profile'; end if;
    insert into public.user_roles(user_id,role) values(target_user,'teacher');
    if teacher_id is null then
      insert into public.teachers(user_id,name,email,phone,position,department_id,employee_code,status,is_active)
      values(target_user,target_label,mail,details->>'phone',details->>'position',(details->>'department_id')::uuid,
        staff_code,'active',true) returning * into saved;
    else
      update public.teachers set user_id=target_user,name=target_label,email=mail,phone=details->>'phone',
        position=details->>'position',department_id=(details->>'department_id')::uuid,employee_code=staff_code,
        status='active',is_active=true where id=teacher_id and user_id is null returning * into saved;
      if not found then raise exception 'Directory entry unavailable'; end if;
    end if;
  else
    if not owner_access and (teacher_id is null or not public.personnel_teacher(target_user)
       or not exists(select from public.teachers where id=teacher_id and user_id=target_user for update))
       then raise insufficient_privilege; end if;
    select coalesce(full_name,'Staff'),status,must_change_password into strict target_label,target_status,was_required from public.profiles
      where user_id=target_user for update;
    if exists(select from public.teacher_account_events where target=target_user and outcome='pending')
      then raise exception 'Reset in progress'; end if;
    if op='reset_password' then
      if not owner_access and target_status<>'active' then raise insufficient_privilege; end if;
      update public.profiles set must_change_password=true where user_id=target_user;
    else
      new_status:=case when op='suspend' then 'inactive' else 'active' end;
      update public.profiles set status=new_status where user_id=target_user;
      update public.teachers set status=new_status where user_id=target_user;
    end if;
  end if;
  insert into public.teacher_account_events(actor,target,actor_name,target_name,operation,previous_change_required,outcome)
    values(caller,target_user,actor_label,target_label,op,was_required,case when op='reset_password' then 'pending' else 'success' end)
    returning event_id into event;
  return jsonb_build_object('event',event,'teacher',to_jsonb(saved));
end $$;

-- Do not allow promotion or role removal between authorization and the Auth API response.
create function public.guard_pending_teacher_reset() returns trigger
language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
  if tg_table_name='staff_assignments' then
    select user_id into uid from public.user_roles where id=new.role_id for update;
  else
    if tg_op='DELETE' then uid:=old.user_id; else uid:=new.user_id;end if;
  end if;
  if exists(select from public.teacher_account_events where target=uid and outcome='pending')
    then raise exception 'Reset in progress'; end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.guard_pending_teacher_reset() from public,anon,authenticated;
create trigger prevent_role_change_during_reset before insert or update or delete on public.user_roles
  for each row execute function public.guard_pending_teacher_reset();
create trigger prevent_assignment_during_reset before insert or update on public.staff_assignments
  for each row execute function public.guard_pending_teacher_reset();

create function public.finish_teacher_reset(ticket uuid,caller uuid,success boolean) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid; was_required boolean;
begin
  if success is null then raise exception 'Missing reset outcome'; end if;
  update public.teacher_account_events set outcome=case when success then 'success' else 'failed' end
    where event_id=ticket and actor=caller and operation='reset_password' and outcome='pending'
    returning target,previous_change_required into strict uid,was_required;
  update public.profiles set must_change_password=success or coalesce(was_required,true) where user_id=uid;
end $$;
revoke all on function public.manage_teacher_account(uuid,text,uuid,uuid,jsonb),
  public.finish_teacher_reset(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.manage_teacher_account(uuid,text,uuid,uuid,jsonb),
  public.finish_teacher_reset(uuid,uuid,boolean) to service_role;
commit;
