-- Emergency rollback only. Reinstates the old personal-data reset.
-- Keep current passwords, session revocations and restricted audit records.
begin;
set local lock_timeout='5s';
drop trigger invalidate_student_recovery_profile on public.students;
drop trigger invalidate_student_recovery_password on public.student_credentials;
drop function public.invalidate_student_recovery();
drop function public.issue_student_recovery(text,text,uuid);
drop function public.redeem_student_recovery(text,text);
update public.student_recovery set invalidated_at=clock_timestamp()
 where consumed_at is null and invalidated_at is null;
alter table public.student_recovery rename to student_recovery_retired_20270101;
alter index public.student_recovery_pkey rename to retired_recovery_pk_20270101;
alter index public.student_recovery_recent rename to retired_recovery_recent_20270101;
alter index public.student_recovery_one_live rename to retired_recovery_live_20270101;

CREATE OR REPLACE FUNCTION public.admin_set_student_password(_student_db_id uuid, _new_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
      begin
        if not public.staff_can('registrar') then raise insufficient_privilege; end if;
        return public.internal_admin_set_student_password($1,$2);
      end $function$
;
CREATE OR REPLACE FUNCTION public.student_change_password(_token uuid, _old_password text, _new_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.student_forgot_password(_student_id text, _verification text, _new_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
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
$function$
;
CREATE OR REPLACE FUNCTION public.student_login(_identifier text, _password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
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
$function$
;
revoke all on function public.student_forgot_password(text,text,text) from public;
grant execute on function public.student_forgot_password(text,text,text) to anon,authenticated,service_role;
commit;
