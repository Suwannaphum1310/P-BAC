-- Read only. Require all booleans true before installing.
select to_regclass('public.student_recovery') is null
 and to_regprocedure('public.issue_student_recovery(text,text,uuid)') is null
 and to_regprocedure('public.redeem_student_recovery(text,text)') is null
 and to_regprocedure('public.invalidate_student_recovery()') is null as clear_names,
 (select count(*)=4 from pg_proc where pronamespace='public'::regnamespace and
 (proname,md5(replace(prosrc,chr(13),''))) in (('admin_set_student_password','f76a35bdf9228941a57b73f8218508bd'),
 ('student_change_password','ce9e7536f7159495f36569cc5e1e5b0f'),
 ('student_forgot_password','866c07a4d09cd7057b3c1f4b601ee4a4'),
 ('student_login','3f62f2353301672c0e3a34649eabdf0f'))) as expected_functions,
 to_regprocedure('public.staff_can(text)') is not null
 and to_regprocedure('extensions.gen_random_bytes(integer)') is not null
 and to_regprocedure('extensions.digest(text,text)') is not null
 and not has_function_privilege('authenticated','public.internal_admin_set_student_password(uuid,text)','execute') as dependencies;
