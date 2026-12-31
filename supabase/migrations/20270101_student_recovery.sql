-- Student credentials are independent of Supabase Auth. Install with the Edge Function.
begin;
create table public.student_recovery (
  student_db_id uuid not null references public.students(id) on delete cascade,
  token_hash bytea primary key,
  issued_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp() + interval '15 minutes',
  issued_by uuid, -- NULL for email. Never store the raw code or destination.
  consumed_at timestamptz,
  invalidated_at timestamptz
);
create index student_recovery_recent on public.student_recovery(issued_at);
create unique index student_recovery_one_live on public.student_recovery(student_db_id)
  where consumed_at is null and invalidated_at is null;
alter table public.student_recovery enable row level security;
revoke all on public.student_recovery from public, anon, authenticated, service_role;

-- Serialise issuance, including the aggregate Brevo budget. No new code on
-- unknown/mismatched/shared addresses. Registrar codes never travel by email.
create function public.issue_student_recovery(_student_id text, _email text, _target_id uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.students;
  actor uuid;
  secret text;
  stamp timestamptz;
begin
  if _target_id is not null then
    if auth.uid() is null or public.staff_can('registrar') is not true then
      raise insufficient_privilege;
    end if;
    actor := auth.uid();
    select * into s from public.students where id = _target_id and student_id = _student_id for update;
  else
    if auth.role() is distinct from 'service_role' then raise insufficient_privilege; end if;
    select * into s from public.students
      where lower(student_id) = lower(btrim(_student_id))
        and lower(btrim(email)) = lower(btrim(_email))
        and btrim(email) ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      for update;
  end if;
  if s.id is null or s.status is distinct from 'active' then return null; end if;
  if actor is null and exists(select 1 from public.students other
    where other.id <> s.id and lower(btrim(other.email)) = lower(btrim(s.email))) then
    return null;
  end if;
  perform pg_advisory_xact_lock(7010101);
  stamp := clock_timestamp();
  delete from public.student_recovery where issued_at < stamp - interval '30 days';
  if actor is null then
    if exists(select 1 from public.student_recovery where student_db_id=s.id
      and ((issued_by is null and issued_at > stamp - interval '60 seconds')
        or (issued_by is not null and expires_at > stamp and consumed_at is null and invalidated_at is null)))
      or (select count(*) from public.student_recovery where student_db_id=s.id and issued_by is null
        and issued_at > stamp - interval '1 hour') >= 3
      or (select count(*) from public.student_recovery where issued_by is null
        and issued_at > stamp - interval '1 hour') >= 30
      or (select count(*) from public.student_recovery where issued_by is null
        and issued_at > stamp - interval '24 hours') >= 150
    then return null; end if;
  end if;
  update public.student_recovery set invalidated_at=stamp
    where student_db_id=s.id and consumed_at is null and invalidated_at is null;
  secret := encode(extensions.gen_random_bytes(16),'hex');
  insert into public.student_recovery(student_db_id,token_hash,issued_by)
    values(s.id, extensions.digest(secret,'sha256'), actor);
  return jsonb_build_object('code',secret,'email',case when actor is null then btrim(s.email) end);
end $$;
revoke all on function public.issue_student_recovery(text,text,uuid) from public,anon;
grant execute on function public.issue_student_recovery(text,text,uuid) to authenticated,service_role;

-- Invalidate outstanding links even when a staff member changes the student record.
create function public.invalidate_student_recovery() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if tg_table_name='students' then target := new.id; else target := new.student_db_id; end if;
  update public.student_recovery set invalidated_at=clock_timestamp()
    where student_db_id=target and consumed_at is null and invalidated_at is null;
  return new;
end $$;
revoke all on function public.invalidate_student_recovery() from public,anon,authenticated;
create trigger invalidate_student_recovery_profile after update of email,student_id,status on public.students
  for each row when (old.email is distinct from new.email or old.student_id is distinct from new.student_id
    or old.status is distinct from new.status) execute function public.invalidate_student_recovery();
create trigger invalidate_student_recovery_password after insert or update of password_hash on public.student_credentials
  for each row execute function public.invalidate_student_recovery();

create function public.redeem_student_recovery(_code text,_new_password text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  h bytea;
  target uuid;
begin
  if _code is null or _code !~ '^[0-9a-f]{32}$' or _new_password is null
     or length(btrim(_new_password)) < 8 or octet_length(_new_password)>72
     or btrim(_new_password) <> _new_password then return false; end if;
  h := extensions.digest(_code,'sha256');
  select student_db_id into target from public.student_recovery where token_hash=h;
  if target is null then return false; end if;
  perform 1 from public.students where id=target and status='active' for update;
  if not found then return false; end if;
  perform 1 from public.student_credentials where student_db_id=target for update;
  update public.student_recovery set consumed_at=clock_timestamp()
    where token_hash=h and student_db_id=target and consumed_at is null and invalidated_at is null
      and expires_at>clock_timestamp();
  if not found then return false; end if;
  insert into public.student_credentials(student_db_id,password_hash,must_change_password)
    values(target,public.pbac_hash_password(_new_password),false)
    on conflict (student_db_id) do update set password_hash=excluded.password_hash,
      must_change_password=false,updated_at=clock_timestamp();
  update public.student_sessions set revoked=true where student_db_id=target and not revoked;
  return true;
end $$;
revoke all on function public.redeem_student_recovery(text,text) from public;
grant execute on function public.redeem_student_recovery(text,text) to anon,authenticated;

-- Retire the old personal-data reset even for stale clients.
drop function public.student_forgot_password(text,text,text);

-- Serialize credential changes with logins so an old password cannot mint
-- a live session while a reset is committing. Preserve existing RPC shapes.
create or replace function public.student_login(_identifier text, _password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_student public.students;
  v_cred public.student_credentials;
  v_token uuid;
begin
  select * into v_student
  from public.students
  where lower(student_id) = lower(trim(_identifier))
     or lower(coalesce(email, '')) = lower(trim(_identifier))
  order by created_at asc
  limit 1;

  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into v_cred
  from public.student_credentials
  where student_db_id = v_student.id for update;

  if v_cred.student_db_id is null then
    return jsonb_build_object('ok', false, 'error', 'no_password');
  end if;

  if not public.pbac_verify_student_password(v_cred.password_hash, _password) then
    return jsonb_build_object('ok', false, 'error', 'invalid_password');
  end if;

  if v_student.status = 'suspended' then
    return jsonb_build_object('ok', false, 'error', 'suspended');
  end if;

  -- Transparently upgrade legacy SHA-256 hashes to bcrypt on successful login.
  if v_cred.password_hash like 'sha256:%' then
    update public.student_credentials
    set password_hash = public.pbac_hash_password(_password),
        updated_at = now()
    where student_db_id = v_student.id;
  end if;

  insert into public.student_sessions (student_db_id)
  values (v_student.id)
  returning token into v_token;

  return jsonb_build_object(
    'ok', true,
    'token', v_token,
    'must_change_password', v_cred.must_change_password,
    'student', jsonb_build_object(
      'id', v_student.id,
      'student_id', v_student.student_id,
      'first_name', v_student.first_name,
      'last_name', v_student.last_name,
      'email', v_student.email,
      'phone', v_student.phone,
      'avatar_url', v_student.avatar_url,
      'department_id', v_student.department_id,
      'address', v_student.address,
      'education_level', v_student.education_level,
      'year', v_student.year,
      'gpa', v_student.gpa,
      'status', v_student.status,
      'updated_at', v_student.updated_at
    )
  );
end;
$$;

create or replace function public.student_change_password(_token uuid, _old_password text, _new_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_student public.students;
  v_cred public.student_credentials;
begin
  if length(trim(coalesce(_new_password, ''))) < 8 or octet_length(trim(_new_password)) > 72 then
    return jsonb_build_object('ok', false, 'error', 'weak_password');
  end if;

  v_student := public.pbac_student_from_token(_token);
  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_session');
  end if;

  select * into v_cred from public.student_credentials where student_db_id = v_student.id for update;
  if v_cred.student_db_id is null
     or not public.pbac_verify_student_password(v_cred.password_hash, _old_password) then
    return jsonb_build_object('ok', false, 'error', 'invalid_password');
  end if;

  update public.student_credentials
  set password_hash = public.pbac_hash_password(trim(_new_password)),
      must_change_password = false,
      updated_at = now()
  where student_db_id = v_student.id;

  update public.student_sessions
  set revoked = true
  where student_db_id = v_student.id
    and token <> _token;

  return jsonb_build_object('ok', true);
end;
$$;

-- Initial enrollment only. Existing accounts use a one-time recovery grant.
create or replace function public.admin_set_student_password(_student_db_id uuid,_new_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public.staff_can('registrar') is not true then raise insufficient_privilege; end if;
  if length(btrim(coalesce(_new_password,''))) < 8 or octet_length(btrim(_new_password)) > 72 then
    return jsonb_build_object('ok',false,'error','weak_password');
  end if;
  perform 1 from public.students where id=_student_db_id for update;
  if not found then return jsonb_build_object('ok',false,'error','not_found'); end if;
  if exists(select from public.student_credentials where student_db_id=_student_db_id) then
    return jsonb_build_object('ok',false,'error','recovery_required');
  end if;
  return public.internal_admin_set_student_password(_student_db_id,_new_password);
end $$;
commit;
