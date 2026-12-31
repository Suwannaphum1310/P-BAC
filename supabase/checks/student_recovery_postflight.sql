select to_regprocedure('public.student_forgot_password(text,text,text)') is null as legacy_disabled,
 (select relrowsecurity from pg_class where oid='public.student_recovery'::regclass)
 and not has_table_privilege('anon','public.student_recovery','select')
 and not has_table_privilege('authenticated','public.student_recovery','select') as private_grants,
 has_function_privilege('anon','public.redeem_student_recovery(text,text)','execute')
 and not has_function_privilege('anon','public.issue_student_recovery(text,text,uuid)','execute')
 and has_function_privilege('authenticated','public.issue_student_recovery(text,text,uuid)','execute')
 and has_function_privilege('service_role','public.issue_student_recovery(text,text,uuid)','execute') as rpc_access,
 (select count(*)=2 from pg_trigger where tgname in ('invalidate_student_recovery_password','invalidate_student_recovery_profile') and tgenabled='O') as triggers_enabled;
