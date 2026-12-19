-- ============================================================
-- P-BAC notification + staff directory hardening — 2026-12-07
-- Run in Supabase Dashboard > SQL Editor, after
-- 20261206_student_privacy.sql.
-- Safe to run more than once (idempotent).
--
-- What this does:
--   1. Lets admins read the full user_roles / profiles directory
--      (needed by AdminUserRoles) without exposing it to anon.
--   2. Replaces the permissive notifications INSERT policy with a
--      staff-only one and removes anon access to notifications.
--   3. Adds public.notify_role() so staff can fan out a notification
--      to a role without reading user_roles directly.
--   4. Revokes the legacy create_notification() RPC from clients.
-- ============================================================

-- ------------------------------------------------------------
-- 1) Admin directory access
-- ------------------------------------------------------------
drop policy if exists "Admins can view all roles" on public.user_roles;
create policy "Admins can view all roles"
  on public.user_roles for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- ------------------------------------------------------------
-- 2) Notifications: staff-only insert, no anon access
-- ------------------------------------------------------------
drop policy if exists "Service can insert notifications" on public.notifications;
drop policy if exists "Staff can insert notifications" on public.notifications;

create policy "Staff can insert notifications"
  on public.notifications for insert to authenticated
  with check (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  );

revoke all on public.notifications from anon;
grant select, insert, update, delete on public.notifications to authenticated;

-- Legacy helper has no role check and bypasses RLS. The app inserts
-- notifications directly, so close the RPC to clients.
revoke all on function public.create_notification(uuid, text, text, text, text) from public;
revoke all on function public.create_notification(uuid, text, text, text, text) from anon;
revoke all on function public.create_notification(uuid, text, text, text, text) from authenticated;
grant execute on function public.create_notification(uuid, text, text, text, text) to service_role;

-- ------------------------------------------------------------
-- 3) Role fan-out RPC (staff only)
-- ------------------------------------------------------------
create or replace function public.notify_role(
  _role public.app_role,
  _title text,
  _message text,
  _type text default 'info',
  _link text default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer := 0;
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'teacher')) then
    return 0;
  end if;

  if nullif(trim(coalesce(_title, '')), '') is null
     or nullif(trim(coalesce(_message, '')), '') is null then
    return 0;
  end if;

  insert into public.notifications (user_id, title, message, type, link)
  select ur.user_id,
         _title,
         _message,
         coalesce(nullif(trim(_type), ''), 'info'),
         _link
  from public.user_roles ur
  where ur.role = _role
    and ur.user_id is not null;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.notify_role(public.app_role, text, text, text, text) from public;
revoke all on function public.notify_role(public.app_role, text, text, text, text) from anon;
grant execute on function public.notify_role(public.app_role, text, text, text, text) to authenticated;

comment on function public.notify_role(public.app_role, text, text, text, text)
  is 'Fan out one notification to every user with the given role. Staff only; anon gets 0.';
