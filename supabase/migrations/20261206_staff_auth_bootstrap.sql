-- ============================================================
-- P-BAC: Staff authentication bootstrap / role assignment
-- Date: 2026-12-06
-- Run in: Supabase Dashboard > SQL Editor (as postgres/service role)
-- ============================================================
--
-- หลังปิดช่องโหว่ demo login แล้ว อาจารย์/ผู้ดูแลระบบต้องมีบัญชี
-- Supabase Auth จริง และมีแถวใน public.user_roles
--
-- ขั้นตอน:
--   1) Authentication > Users > Add user (email + password, confirm email)
--   2) รันฟังก์ชันด้านล่างเพื่อกำหนดบทบาท:
--        select public.assign_staff_role_by_email('you@example.com', 'admin');
--        select public.assign_staff_role_by_email('teacher@example.com', 'teacher');
-- ============================================================

create or replace function public.assign_staff_role_by_email(
  _email text,
  _role public.app_role default 'teacher'
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid;
begin
  if _role not in ('admin', 'teacher') then
    raise exception 'role must be admin or teacher';
  end if;

  select id into v_user_id
  from auth.users
  where lower(email) = lower(trim(_email))
  limit 1;

  if v_user_id is null then
    raise exception 'No Supabase Auth user found for email %', _email;
  end if;

  -- ทำให้มีโปรไฟล์พื้นฐาน
  insert into public.profiles (user_id, email, full_name)
  values (
    v_user_id,
    lower(trim(_email)),
    coalesce((select raw_user_meta_data->>'full_name' from auth.users where id = v_user_id), split_part(_email, '@', 1))
  )
  on conflict (user_id) do update
    set email = excluded.email
  ;

  -- กำหนดบทบาท (หนึ่งบทบาทต่อผู้ใช้)
  insert into public.user_roles (user_id, role)
  values (v_user_id, _role)
  on conflict (user_id, role) do nothing;

  -- ถ้าเคยมีบทบาทอื่น ให้เหลือบทบาทที่กำหนด
  delete from public.user_roles
  where user_id = v_user_id
    and role <> _role;

  return v_user_id;
end;
$$;

-- อนุญาตให้เฉพาะ service_role/postgres เรียกใช้ (ไม่เปิดให้ anon/authenticated)
revoke all on function public.assign_staff_role_by_email(text, public.app_role) from public;
revoke all on function public.assign_staff_role_by_email(text, public.app_role) from anon;
revoke all on function public.assign_staff_role_by_email(text, public.app_role) from authenticated;

comment on function public.assign_staff_role_by_email(text, public.app_role)
  is 'One-time staff bootstrap: assign admin/teacher role to an existing Supabase Auth user. Execute from SQL Editor only.';

-- ============================================================
-- ล้างข้อมูลรับรองเก่าที่เคยฝังใน teachers.bio (ถ้ามี)
-- ============================================================
update public.teachers
set bio = nullif(
  trim(
    regexp_replace(
      coalesce(bio, ''),
      '\s*<!--PBAC_AUTH:[\s\S]*?-->\s*',
      '',
      'g'
    )
  ),
  ''
)
where bio like '%<!--PBAC_AUTH:%';
