-- ============================================================
-- P-BAC Teacher Account Provisioning & Soft-Delete Hardening
-- Date: 2026-12-17
-- Run in: Supabase Dashboard > SQL Editor (as postgres/service role)
-- Safe to run more than once (idempotent).
--
-- What this does:
--   1. profiles: add status ('active' | 'inactive') and
--      must_change_password (boolean, default true).
--   2. teachers: add user_id (auth.users), employee_code, status.
--   3. user_roles: guarantee role is one of admin/teacher/student.
--   4. Add is_active_user() and make has_role() require an active
--      profile, so every RLS policy using has_role() blocks inactive
--      accounts automatically.
--   5. Recreate RLS policies for profiles / teachers / user_roles.
--   6. Guard sensitive account columns from self-editing.
-- ============================================================

-- ------------------------------------------------------------
-- 1) profiles: account status + force password change
-- ------------------------------------------------------------
alter table public.profiles
  add column if not exists status text not null default 'active';

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'must_change_password'
  ) then
    alter table public.profiles
      add column must_change_password boolean not null default true;

    -- Existing accounts were created before temporary-password
    -- provisioning; do not lock them out on their next login.
    -- New profile rows keep the DEFAULT true.
    update public.profiles set must_change_password = false;
  end if;
end $$;

update public.profiles
set status = 'active'
where status is null or status not in ('active', 'inactive');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_status_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_status_check
      check (status in ('active', 'inactive'));
  end if;
end $$;

-- Make sure every existing auth user has a profile row.
insert into public.profiles (user_id, email, full_name, status, must_change_password)
select
  u.id,
  lower(u.email),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(u.email, ''), '@', 1)
  ),
  'active',
  false
from auth.users u
where u.email is not null
on conflict (user_id) do nothing;

-- ------------------------------------------------------------
-- 2) teachers: link to auth user + employee_code + account status
-- ------------------------------------------------------------
alter table public.teachers
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists employee_code text,
  add column if not exists status text not null default 'active';

update public.teachers
set status = 'active'
where status is null or status not in ('active', 'inactive');

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'teachers_status_check'
      and conrelid = 'public.teachers'::regclass
  ) then
    alter table public.teachers
      add constraint teachers_status_check
      check (status in ('active', 'inactive'));
  end if;
end $$;

create unique index if not exists teachers_user_id_unique
  on public.teachers (user_id)
  where user_id is not null;

create unique index if not exists teachers_employee_code_unique
  on public.teachers (lower(btrim(employee_code)))
  where employee_code is not null and btrim(employee_code) <> '';

create index if not exists teachers_department_id_idx
  on public.teachers (department_id);

-- Backfill teachers.user_id for legacy rows that match an existing
-- profile by email (one teacher row per email).
with matches as (
  select distinct on (lower(btrim(t.email)))
    t.id as teacher_id,
    p.user_id
  from public.teachers t
  join public.profiles p
    on p.email is not null
   and lower(btrim(t.email)) = lower(btrim(p.email))
  where t.user_id is null
    and t.email is not null
    and not exists (
      select 1 from public.teachers t2 where t2.user_id = p.user_id
    )
  order by lower(btrim(t.email)), t.created_at asc
)
update public.teachers t
set user_id = m.user_id
from matches m
where t.id = m.teacher_id;

-- ------------------------------------------------------------
-- 3) user_roles: restrict role values explicitly
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'user_roles_role_allowed_check'
      and conrelid = 'public.user_roles'::regclass
  ) then
    alter table public.user_roles
      add constraint user_roles_role_allowed_check
      check (role::text in ('admin', 'teacher', 'student'));
  end if;
end $$;

-- ------------------------------------------------------------
-- 4) Active-account helpers
-- ------------------------------------------------------------
create or replace function public.is_active_user(_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = _user_id
      and p.status = 'active'
  );
$$;

-- Every policy that calls has_role() now also requires an active profile.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_active_user(_user_id)
    and exists (
      select 1
      from public.user_roles ur
      where ur.user_id = _user_id
        and ur.role = _role
    );
$$;

-- ------------------------------------------------------------
-- 5) Guard sensitive account columns from self-service edits
-- ------------------------------------------------------------
create or replace function public.guard_profile_account_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() is null for service_role / SQL editor operations.
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    if new.user_id is distinct from old.user_id then
      raise exception 'user_id cannot be changed';
    end if;

    if new.status is distinct from old.status then
      raise exception 'Only administrators can change account status';
    end if;

    if new.must_change_password is distinct from old.must_change_password then
      -- A teacher may only clear the flag after changing their password.
      if not (old.must_change_password is true and new.must_change_password is false) then
        raise exception 'Invalid must_change_password change';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_account_fields on public.profiles;
create trigger guard_profile_account_fields
  before update on public.profiles
  for each row execute function public.guard_profile_account_fields();

create or replace function public.guard_teacher_account_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    if tg_op = 'INSERT' then
      raise exception 'Only administrators can add teachers';
    end if;

    if new.user_id is distinct from old.user_id
       or new.employee_code is distinct from old.employee_code
       or new.status is distinct from old.status then
      raise exception 'Only administrators can change teacher account fields';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_teacher_account_fields on public.teachers;
create trigger guard_teacher_account_fields
  before insert or update on public.teachers
  for each row execute function public.guard_teacher_account_fields();

-- Keep the new-user trigger explicit about the new columns.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, full_name, email, status, must_change_password)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'อาจารย์ใหม่'),
    new.email,
    'active',
    true
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 6) Rebuild RLS policies for account-related tables
-- ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.teachers enable row level security;
alter table public.user_roles enable row level security;

do $$
declare
  r record;
begin
  for r in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'teachers', 'user_roles')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles ---------------------------------------------------
-- Own profile SELECT stays available even for inactive accounts so
-- the app can detect status = 'inactive' and force sign-out.
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = user_id and public.is_active_user(auth.uid()))
  with check (auth.uid() = user_id and public.is_active_user(auth.uid()));

create policy "Admins can view all profiles"
  on public.profiles for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can update all profiles"
  on public.profiles for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- teachers ---------------------------------------------------
create policy "Public can view active teachers"
  on public.teachers for select
  using (is_active = true and status = 'active');

create policy "Staff can view all teachers"
  on public.teachers for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  );

create policy "Admins can insert teachers"
  on public.teachers for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Staff can update teachers"
  on public.teachers for update to authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  )
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  );

create policy "Admins can delete teachers"
  on public.teachers for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- user_roles -------------------------------------------------
create policy "Users can view their own roles"
  on public.user_roles for select to authenticated
  using (auth.uid() = user_id);

create policy "Admins can view all roles"
  on public.user_roles for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can insert roles"
  on public.user_roles for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Admins can update roles"
  on public.user_roles for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Admins can delete roles"
  on public.user_roles for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Execute grants (RLS still applies)
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.teachers to authenticated;
grant select, insert, update, delete on public.user_roles to authenticated;

comment on column public.profiles.status is
  'Account status: active = can use the system, inactive = suspended (soft delete)';
comment on column public.profiles.must_change_password is
  'When true, the user is forced to /force-change-password before using the portal';
comment on column public.teachers.user_id is
  'Links the teacher directory row to the Supabase Auth user';
comment on column public.teachers.employee_code is
  'Teacher/employee code (unique, case-insensitive)';
comment on column public.teachers.status is
  'Account status: active = enabled, inactive = suspended (soft delete)';
