-- ============================================================
-- P-BAC student credential & privacy hardening — 2026-12-07
-- Run in Supabase Dashboard > SQL Editor.
-- Safe to run more than once (idempotent).
--
-- What this does:
--   1. Moves student passwords out of public.students.address into
--      a dedicated table that anon cannot read.
--   2. Adds server-side login / password / profile RPCs so the
--      student portal never needs anon table access.
--   3. Adds a limited application-status RPC.
--   4. Locks public.students and public.applications to staff only.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1) Credential + session tables
-- ------------------------------------------------------------
create table if not exists public.student_credentials (
  student_db_id uuid primary key references public.students(id) on delete cascade,
  password_hash text not null,
  must_change_password boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.student_credentials enable row level security;

create table if not exists public.student_sessions (
  token uuid primary key default gen_random_uuid(),
  student_db_id uuid not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  revoked boolean not null default false
);

create index if not exists student_sessions_student_idx
  on public.student_sessions (student_db_id, expires_at desc);

alter table public.student_sessions enable row level security;

-- ------------------------------------------------------------
-- 2) Helpers
-- ------------------------------------------------------------
create or replace function public.pbac_sha256(_text text)
returns text
language sql
immutable
set search_path = public, extensions, pg_temp
as $$
  select encode(digest(coalesce(_text, ''), 'sha256'), 'hex');
$$;

create or replace function public.pbac_hash_password(_password text)
returns text
language sql
volatile
set search_path = public, extensions, pg_temp
as $$
  select crypt(coalesce(_password, ''), gen_salt('bf', 10));
$$;

create or replace function public.pbac_verify_student_password(_hash text, _password text)
returns boolean
language plpgsql
stable
set search_path = public, extensions, pg_temp
as $$
begin
  if _hash is null or _hash = '' then
    return false;
  end if;

  -- Legacy rows migrated from students.address use unsalted SHA-256.
  if _hash like 'sha256:%' then
    return _hash = 'sha256:' || public.pbac_sha256(_password);
  end if;

  return _hash = crypt(coalesce(_password, ''), _hash);
end;
$$;

-- Resolve a valid student session token to a student row.
create or replace function public.pbac_student_from_token(_token uuid)
returns public.students
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select s.*
  from public.student_sessions ss
  join public.students s on s.id = ss.student_db_id
  where ss.token = _token
    and ss.revoked = false
    and ss.expires_at > now()
  limit 1;
$$;

-- ------------------------------------------------------------
-- 3) Backfill legacy credentials from students.address
--    and strip credentials out of address text.
-- ------------------------------------------------------------
do $$
declare
  r record;
  v_addr jsonb;
  v_hash text;
  v_text text;
begin
  for r in select id, address from public.students loop
    if r.address is null or left(trim(r.address), 1) <> '{' then
      continue;
    end if;

    begin
      v_addr := r.address::jsonb;
    exception when others then
      v_addr := null;
    end;

    if v_addr is null then
      continue;
    end if;

    -- Prefer the most recent plaintext password, then the stored hash,
    -- then the initial password. Only the resulting hash is kept.
    v_hash := nullif(v_addr->>'currentPassword', '');
    if v_hash is not null then
      v_hash := public.pbac_sha256(v_hash);
    else
      v_hash := nullif(v_addr->>'passwordHash', '');
      if v_hash is not null then
        -- Older rows stored a bare hex digest; tolerate a legacy prefix.
        v_hash := regexp_replace(v_hash, '^sha256:', '');
      end if;
      if v_hash is null then
        v_hash := nullif(v_addr->>'initialPassword', '');
        if v_hash is not null then
          v_hash := public.pbac_sha256(v_hash);
        end if;
      end if;
    end if;

    insert into public.student_credentials (student_db_id, password_hash, must_change_password)
    values (
      r.id,
      'sha256:' || coalesce(v_hash, public.pbac_sha256('123456')),
      v_hash is null
    )
    on conflict (student_db_id) do nothing;

    v_text := nullif(trim(coalesce(v_addr->>'addressText', '')), '');
    update public.students set address = v_text where id = r.id;
  end loop;
end $$;

-- Clean packed credentials out of application address fields too.
do $$
declare
  r record;
  v_addr jsonb;
  v_text text;
begin
  for r in select id, address from public.applications loop
    if r.address is null or left(trim(r.address), 1) <> '{' then
      continue;
    end if;
    begin
      v_addr := r.address::jsonb;
    exception when others then
      v_addr := null;
    end;
    if v_addr is null then
      continue;
    end if;
    v_text := nullif(trim(coalesce(v_addr->>'addressText', '')), '');
    update public.applications set address = coalesce(v_text, '') where id = r.id;
  end loop;
end $$;

-- ------------------------------------------------------------
-- 4) Student authentication RPCs
-- ------------------------------------------------------------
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
  where student_db_id = v_student.id;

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

create or replace function public.student_profile(_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_student public.students;
begin
  v_student := public.pbac_student_from_token(_token);
  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_session');
  end if;

  return jsonb_build_object(
    'ok', true,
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

create or replace function public.student_update_profile(_token uuid, _patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_student public.students;
begin
  v_student := public.pbac_student_from_token(_token);
  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_session');
  end if;

  update public.students
  set first_name = coalesce(nullif(trim(_patch->>'first_name'), ''), first_name),
      last_name = coalesce(nullif(trim(_patch->>'last_name'), ''), last_name),
      email = case when _patch ? 'email' then nullif(trim(_patch->>'email'), '') else email end,
      phone = case when _patch ? 'phone' then nullif(trim(_patch->>'phone'), '') else phone end,
      avatar_url = case when _patch ? 'avatar_url' then nullif(_patch->>'avatar_url', '') else avatar_url end,
      updated_at = now()
  where id = v_student.id;

  return public.student_profile(_token);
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
  if length(trim(coalesce(_new_password, ''))) < 4 then
    return jsonb_build_object('ok', false, 'error', 'weak_password');
  end if;

  v_student := public.pbac_student_from_token(_token);
  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_session');
  end if;

  select * into v_cred from public.student_credentials where student_db_id = v_student.id;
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

-- Self-service reset with old password OR registered email OR 13-digit ID card.
create or replace function public.student_forgot_password(
  _student_id text,
  _verification text,
  _new_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_student public.students;
  v_cred public.student_credentials;
  v_input text := trim(coalesce(_verification, ''));
  v_digits text := regexp_replace(coalesce(_verification, ''), '\D', '', 'g');
  v_match boolean := false;
begin
  if length(trim(coalesce(_new_password, ''))) < 4 then
    return jsonb_build_object('ok', false, 'error', 'weak_password');
  end if;

  select * into v_student
  from public.students
  where lower(student_id) = lower(trim(_student_id))
  limit 1;

  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into v_cred from public.student_credentials where student_db_id = v_student.id;

  if v_cred.student_db_id is not null
     and public.pbac_verify_student_password(v_cred.password_hash, v_input) then
    v_match := true;
  end if;

  if not v_match and v_student.email is not null
     and lower(v_student.email) = lower(v_input) then
    v_match := true;
  end if;

  if not v_match and length(v_digits) = 13 then
    select exists (
      select 1
      from public.applications a
      where regexp_replace(coalesce(a.id_card, ''), '\D', '', 'g') = v_digits
        and lower(a.first_name) = lower(v_student.first_name)
        and lower(a.last_name) = lower(v_student.last_name)
    ) into v_match;
  end if;

  if not v_match then
    return jsonb_build_object('ok', false, 'error', 'verification_failed');
  end if;

  insert into public.student_credentials (student_db_id, password_hash, must_change_password)
  values (v_student.id, public.pbac_hash_password(trim(_new_password)), false)
  on conflict (student_db_id) do update
    set password_hash = excluded.password_hash,
        must_change_password = false,
        updated_at = now();

  update public.student_sessions set revoked = true where student_db_id = v_student.id;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.student_logout(_token uuid)
returns void
language sql
security definer
set search_path = public, extensions, pg_temp
as $$
  update public.student_sessions set revoked = true where token = _token;
$$;

-- ------------------------------------------------------------
-- 5) Staff RPCs for student credentials
-- ------------------------------------------------------------
create or replace function public.admin_set_student_password(_student_db_id uuid, _new_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher')) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  if length(trim(coalesce(_new_password, ''))) < 4 then
    return jsonb_build_object('ok', false, 'error', 'weak_password');
  end if;

  if not exists (select 1 from public.students where id = _student_db_id) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  insert into public.student_credentials (student_db_id, password_hash, must_change_password)
  values (_student_db_id, public.pbac_hash_password(trim(_new_password)), true)
  on conflict (student_db_id) do update
    set password_hash = excluded.password_hash,
        must_change_password = true,
        updated_at = now();

  update public.student_sessions set revoked = true where student_db_id = _student_db_id;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_issue_student_session(_student_db_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_token uuid;
  v_student public.students;
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher')) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select * into v_student from public.students where id = _student_db_id;
  if v_student.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  insert into public.student_sessions (student_db_id)
  values (v_student.id)
  returning token into v_token;

  return jsonb_build_object('ok', true, 'token', v_token);
end;
$$;

create or replace function public.admin_student_credential_status(_student_db_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_cred public.student_credentials;
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher')) then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  select * into v_cred from public.student_credentials where student_db_id = _student_db_id;

  return jsonb_build_object(
    'ok', true,
    'has_password', v_cred.student_db_id is not null,
    'must_change_password', coalesce(v_cred.must_change_password, true),
    'updated_at', v_cred.updated_at
  );
end;
$$;

-- ------------------------------------------------------------
-- 6) Public application-status RPC (limited fields, no PII dump)
-- ------------------------------------------------------------
create or replace function public.check_application_status(_id_card text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_digits text := regexp_replace(coalesce(_id_card, ''), '\D', '', 'g');
  v_result jsonb;
begin
  if length(v_digits) <> 13 then
    return jsonb_build_object('ok', false, 'error', 'invalid_id_card');
  end if;

  select coalesce(jsonb_agg(row_data order by created_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      a.created_at,
      jsonb_build_object(
        'id', a.id,
        'created_at', a.created_at,
        'status', a.status,
        'course', a.course,
        'education_level', a.education_level,
        'prefix', a.prefix,
        'first_name', a.first_name,
        'last_name', a.last_name,
        'phone_masked', case
          when a.phone is null or length(a.phone) < 4 then null
          else '***-***-' || right(regexp_replace(a.phone, '\D', '', 'g'), 4)
        end,
        'previous_school', a.previous_school,
        'gpa', a.gpa,
        'student_id', (
          select s.student_id
          from public.students s
          where lower(s.first_name) = lower(a.first_name)
            and lower(s.last_name) = lower(a.last_name)
          order by s.created_at asc
          limit 1
        ),
        'has_student_account', exists (
          select 1
          from public.students s
          where lower(s.first_name) = lower(a.first_name)
            and lower(s.last_name) = lower(a.last_name)
        )
      ) as row_data
    from public.applications a
    where regexp_replace(coalesce(a.id_card, ''), '\D', '', 'g') = v_digits
  ) rows;

  return jsonb_build_object('ok', true, 'applications', v_result);
end;
$$;

-- ------------------------------------------------------------
-- 7) Public application submission RPC
-- ------------------------------------------------------------
create or replace function public.submit_application(_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_id uuid;
begin
  if nullif(trim(_payload->>'course'), '') is null
     or nullif(trim(_payload->>'first_name'), '') is null
     or nullif(trim(_payload->>'last_name'), '') is null
     or nullif(trim(_payload->>'id_card'), '') is null then
    return jsonb_build_object('ok', false, 'error', 'missing_required_fields');
  end if;

  insert into public.applications (
    course, education_level, prefix, first_name, last_name, id_card,
    birth_date, phone, email, line_id, facebook, address,
    parent_name, parent_relation, parent_phone, parent_occupation,
    chronic_disease, allergies, previous_school, gpa, graduation_year,
    photo_url, id_card_file_url, house_reg_file_url, transcript_file_url,
    medical_cert_file_url, parent_id_file_url
  ) values (
    _payload->>'course',
    nullif(_payload->>'education_level', ''),
    coalesce(_payload->>'prefix', ''),
    _payload->>'first_name',
    _payload->>'last_name',
    _payload->>'id_card',
    nullif(_payload->>'birth_date', '')::date,
    coalesce(_payload->>'phone', ''),
    nullif(_payload->>'email', ''),
    nullif(_payload->>'line_id', ''),
    nullif(_payload->>'facebook', ''),
    coalesce(_payload->>'address', ''),
    coalesce(_payload->>'parent_name', ''),
    coalesce(_payload->>'parent_relation', ''),
    coalesce(_payload->>'parent_phone', ''),
    nullif(_payload->>'parent_occupation', ''),
    nullif(_payload->>'chronic_disease', ''),
    nullif(_payload->>'allergies', ''),
    coalesce(_payload->>'previous_school', ''),
    coalesce(nullif(_payload->>'gpa', '')::numeric, 0),
    coalesce(_payload->>'graduation_year', ''),
    nullif(_payload->>'photo_url', ''),
    nullif(_payload->>'id_card_file_url', ''),
    nullif(_payload->>'house_reg_file_url', ''),
    nullif(_payload->>'transcript_file_url', ''),
    nullif(_payload->>'medical_cert_file_url', ''),
    nullif(_payload->>'parent_id_file_url', '')
  )
  returning id into v_id;

  -- Best-effort admin notification. A notification problem must never
  -- roll back a submitted application.
  begin
    insert into public.notifications (user_id, title, message, type, link)
    select ur.user_id,
           'ใบสมัครใหม่',
           trim(coalesce(_payload->>'first_name', '') || ' ' || coalesce(_payload->>'last_name', ''))
             || ' ได้ส่งใบสมัครเข้าเรียน',
           'info',
           '/dashboard/applications'
    from public.user_roles ur
    where ur.role = 'admin'
      and ur.user_id is not null;
  exception when others then
    null;
  end;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- ------------------------------------------------------------
-- 8) Small public helpers
-- ------------------------------------------------------------
create or replace function public.public_identifier_role(_identifier text)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v text := trim(coalesce(_identifier, ''));
begin
  if v = '' then
    return null;
  end if;

  if exists (
    select 1 from public.students
    where lower(student_id) = lower(v) or lower(coalesce(email, '')) = lower(v)
  ) then
    return 'student';
  end if;

  if exists (
    select 1 from public.applications
    where lower(coalesce(email, '')) = lower(v)
  ) then
    return 'student';
  end if;

  if exists (
    select 1 from public.teachers
    where lower(coalesce(email, '')) = lower(v)
       or lower(name) = lower(v)
  ) then
    return 'staff';
  end if;

  return null;
end;
$$;

create or replace function public.public_college_stats()
returns jsonb
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select jsonb_build_object(
    'departments', (select count(*) from public.departments),
    'teachers', (select count(*) from public.teachers),
    'students', (select count(*) from public.students),
    'news', (select count(*) from public.news)
  );
$$;

-- ------------------------------------------------------------
-- 9) Execute grants
-- ------------------------------------------------------------
revoke all on function public.student_login(text, text) from public;
revoke all on function public.student_profile(uuid) from public;
revoke all on function public.student_update_profile(uuid, jsonb) from public;
revoke all on function public.student_change_password(uuid, text, text) from public;
revoke all on function public.student_forgot_password(text, text, text) from public;
revoke all on function public.student_logout(uuid) from public;
revoke all on function public.admin_set_student_password(uuid, text) from public;
revoke all on function public.admin_issue_student_session(uuid) from public;
revoke all on function public.admin_student_credential_status(uuid) from public;
revoke all on function public.check_application_status(text) from public;
revoke all on function public.submit_application(jsonb) from public;
revoke all on function public.public_identifier_role(text) from public;
revoke all on function public.public_college_stats() from public;
revoke all on function public.pbac_student_from_token(uuid) from public;
revoke all on function public.pbac_sha256(text) from public;
revoke all on function public.pbac_hash_password(text) from public;
revoke all on function public.pbac_verify_student_password(text, text) from public;

grant execute on function public.student_login(text, text) to anon, authenticated;
grant execute on function public.student_profile(uuid) to anon, authenticated;
grant execute on function public.student_update_profile(uuid, jsonb) to anon, authenticated;
grant execute on function public.student_change_password(uuid, text, text) to anon, authenticated;
grant execute on function public.student_forgot_password(text, text, text) to anon, authenticated;
grant execute on function public.student_logout(uuid) to anon, authenticated;
grant execute on function public.admin_set_student_password(uuid, text) to authenticated;
grant execute on function public.admin_issue_student_session(uuid) to authenticated;
grant execute on function public.admin_student_credential_status(uuid) to authenticated;
grant execute on function public.check_application_status(text) to anon, authenticated;
grant execute on function public.submit_application(jsonb) to anon, authenticated;
grant execute on function public.public_identifier_role(text) to anon, authenticated;
grant execute on function public.public_college_stats() to anon, authenticated;

-- ------------------------------------------------------------
-- 10) Lock down PII tables
-- ------------------------------------------------------------
alter table public.students enable row level security;
alter table public.applications enable row level security;

do $$
declare
  r record;
begin
  for r in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('students', 'applications')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy "Staff can read students"
  on public.students for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can insert students"
  on public.students for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can update students"
  on public.students for update to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'))
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can delete students"
  on public.students for delete to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can read applications"
  on public.applications for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can insert applications"
  on public.applications for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can update applications"
  on public.applications for update to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'))
  with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

create policy "Staff can delete applications"
  on public.applications for delete to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher'));

-- ------------------------------------------------------------
-- 11) Table grants (defense in depth)
-- ------------------------------------------------------------
revoke all on public.students from anon;
revoke all on public.applications from anon;
revoke all on public.student_credentials from anon, authenticated;
revoke all on public.student_sessions from anon, authenticated;

grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.applications to authenticated;
