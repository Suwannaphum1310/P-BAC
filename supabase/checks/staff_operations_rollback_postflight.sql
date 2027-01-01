-- After rollback, require staff_operations_preflight.sql ready=true again.
-- Match archive_schema to preflight and the counts in the rollback notice. On repeated
-- rollbacks one row is returned for each archive; verify the exact name.
with archives as (
  select n.oid,n.nspname from pg_namespace n where n.nspname ~ '^pbac_ops_history_[0-9]+$'
    and exists(select from pg_class a where a.relnamespace=n.oid and a.relname='student_access_log'
      and a.oid::text=substring(n.nspname from '[0-9]+$'))
), checks as (
  select n.nspname as archive_schema,
    not has_schema_privilege('anon',n.oid,'USAGE') and not has_schema_privilege('authenticated',n.oid,'USAGE')
    and not has_schema_privilege('service_role',n.oid,'USAGE')
    and (select count(*)=3 from pg_class c where c.relnamespace=n.oid and c.relkind='r'
      and c.relname in ('student_access_log','published_terms','draft_schedule') and c.relrowsecurity
      and not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE')
      and not has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE')
      and not has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE')) as private_archive,
    to_regprocedure('public.admin_issue_student_session(uuid)') is not null
      and to_regprocedure('public.switch_schedule_term(integer,integer)') is not null
      and to_regprocedure('public.import_students(jsonb)') is null
      and to_regprocedure('public.term_readiness(integer)') is null
      and to_regclass('public.student_access_log') is null and to_regclass('public.published_terms') is null
      and not exists(select from pg_attribute where attrelid='public.student_sessions'::regclass
        and not attisdropped and attname='support_access_id') as restored
  from archives n
)
select (private_archive and restored) is true as verified,checks.* from checks;
