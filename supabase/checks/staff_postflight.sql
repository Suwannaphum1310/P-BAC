begin read only;
-- Run inside the installation transaction and independently in the read-only postflight.
do $verify$
declare
  tab text;
  client text;
  relation regclass;
begin
  foreach tab in array array[
    'news','hero_slides','academic_calendar','documents','students','applications','application_trash','user_roles','programs','subjects','schedule_entries','rooms','departments','teachers','profiles','document_downloads','grades','attendance','staff_assignments'
  ] loop
    relation := ('public.'||tab)::regclass;
    if not (select relrowsecurity from pg_class where oid=relation) then
      raise exception 'RLS disabled: %',tab;
    end if;
    foreach client in array array['anon','authenticated'] loop
      if has_table_privilege(client,relation,'TRUNCATE,TRIGGER,REFERENCES') then
        raise exception 'Unexpected table privileges for % on %',client,tab;
      end if;
    end loop;
  end loop;
  foreach tab in array array['grades','attendance','application_trash','staff_assignments'] loop
    if has_table_privilege('anon','public.'||tab,'SELECT,INSERT,UPDATE,DELETE') then
      raise exception 'Unexpected anonymous access to %',tab;
    end if;
  end loop;
  if has_table_privilege('authenticated','public.staff_assignments','INSERT,UPDATE,DELETE')
     or has_function_privilege('anon','public.staff_set_assignment(uuid,text,text[])','EXECUTE')
     or not has_function_privilege('authenticated','public.staff_portal_access()','EXECUTE')
     or not has_function_privilege('anon','public.student_results(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.internal_admin_issue_student_session(uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.internal_admin_set_student_password(uuid,text)','EXECUTE')
     or has_function_privilege('authenticated','public.internal_admin_student_credential_status(uuid)','EXECUTE')
    then raise exception 'Unexpected Staff Portal privileges'; end if;
  if exists(select 1 from public.schedule_entries where year is null or year not between 1 and 3
    or day_of_week like '%::y%') then raise exception 'Invalid schedule rows'; end if;
  if (select count(*) from pg_policies where schemaname='public' and permissive='RESTRICTIVE'
      and policyname in ('staff_gate_insert','staff_gate_update','staff_gate_delete')
      and tablename in ('news','hero_slides','academic_calendar','documents','students','applications','application_trash','user_roles','programs','subjects','schedule_entries','rooms','departments','teachers')) <> 42
    or (select count(*) from pg_policies where schemaname='storage' and tablename='objects'
      and permissive='RESTRICTIVE' and policyname in ('staff_read_private','staff_upload_scope','staff_update_scope','staff_delete_scope')) <> 4
    then raise exception 'Incomplete access policies'; end if;
end $verify$;
select 'VERIFIED' as checks;
commit;
