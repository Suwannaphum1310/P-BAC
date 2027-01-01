-- Requires 20270102_staff_operations. No credential material or session IDs in history.
begin;
set local lock_timeout='3s';

create table public.password_change_events (
  account_kind text not null check (account_kind in ('staff','student')),
  account_id uuid not null,
  changed_at timestamptz not null default clock_timestamp()
);
create index password_change_recent on public.password_change_events(account_kind,account_id,changed_at desc);
alter table public.password_change_events enable row level security;
revoke all on public.password_change_events from public,anon,authenticated,service_role;

-- Supabase Auth owns the credential write. Include recoveries and administrative resets,
-- never interpret a client-supplied field as proof of a successful change.
create function public.record_staff_password_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select from public.user_roles where user_id=new.id and role in ('admin','teacher')) then
    insert into public.password_change_events(account_kind,account_id) values ('staff',new.id);
  end if;
  return new;
end $$;
revoke all on function public.record_staff_password_change() from public,anon,authenticated,service_role;
create trigger pbac_password_change after update of encrypted_password on auth.users
  for each row when (old.encrypted_password is distinct from new.encrypted_password
    and coalesce(new.encrypted_password,'') <> '')
  execute function public.record_staff_password_change();

-- Keep the existing credential verifier and other-device revocation. Logging at this
-- boundary avoids recording legacy password hash upgrades on student login.
create or replace function public.student_change_password(_token uuid,_old_password text,_new_password text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare sid uuid; result jsonb;
begin
  if exists(select from public.student_sessions where token=_token and support_access_id is not null)
    then raise insufficient_privilege; end if;
  select student_db_id into sid from public.student_sessions where token=_token;
  if btrim(_old_password)=btrim(_new_password) then
    return jsonb_build_object('ok',false,'error','same_password');
  end if;
  result:=public.normal_student_change_password(_token,_old_password,_new_password);
  if result->>'ok'='true' then
    insert into public.password_change_events(account_kind,account_id) values ('student',sid);
  end if;
  return result;
end $$;

create function public.my_password_changes(_token uuid default null) returns table(changed_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
declare uid uuid; kind text;
begin
  if _token is null then
    uid:=auth.uid();
    kind:='staff';
    if public.staff_can('teaching') is not true then raise insufficient_privilege; end if;
  else
    kind:='student';
    if exists(select from public.student_sessions where token=_token and support_access_id is not null)
      then raise insufficient_privilege; end if;
    uid:=(public.pbac_student_from_token(_token)).id;
  end if;
  if uid is null then raise insufficient_privilege; end if;
  return query select e.changed_at from public.password_change_events e
    where e.account_kind=kind and e.account_id=uid order by e.changed_at desc limit 20;
end $$;
revoke all on function public.my_password_changes(uuid) from public;
grant execute on function public.my_password_changes(uuid) to authenticated,anon;
commit;
