-- Read-only check before academic_to_staff.sql. Run on 20261230_academic_integrity only.
-- A nonzero count, missing object or false flag means STOP. Do not delete history to pass.
select
 (select count(*) from public.academic_archive) as archived_items,
 (select count(*) from public.schedule_entries where term_key<>0) as nonlegacy_periods,
 (select count(*) from (select 1 from public.schedule_entries
   group by department_id,day_of_week,period_start having count(*)>1) s) as legacy_slot_conflicts,
 (select count(*)=1 and min(term)=0 from public.schedule_term) as legacy_term_active,
 (select count(*)=3 from pg_proc p join (values
   ('public.staff_schedule()','ca436116f626be45abc33b3376a29e23'),
   ('public.staff_class_roster()','b2303ccda4a98d3002171fce78c80cf7'),
   ('public.student_results(uuid)','c235a5281f89edc60f073d25252937be')
 ) expected(signature,body_hash) on p.oid=to_regprocedure(signature)
 where md5(regexp_replace(p.prosrc,'[[:space:]]+',' ','g'))=body_hash) as known_rpcs;
