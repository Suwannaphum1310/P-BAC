-- Run only on a disposable restored database, as its local administrator.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  actor uuid := gen_random_uuid();
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  roleid uuid;
  code text;
  first_code text;
  login jsonb;
begin
  assert to_regprocedure('public.student_forgot_password(text,text,text)') is null;
  assert not has_function_privilege('anon','public.issue_student_recovery(text,text,uuid)','execute');
  assert not has_function_privilege('authenticated','public.internal_admin_set_student_password(uuid,text)','execute');
  assert has_function_privilege('anon','public.redeem_student_recovery(text,text)','execute');
  assert not has_table_privilege('anon','public.student_recovery','select');
  assert not has_table_privilege('authenticated','public.student_recovery','select');
  insert into public.students(id,student_id,first_name,last_name,email)
    values(a,'QA-A-0101','QA','Example','qa-a@example.invalid'),(b,'QA-B-0101','QA','Example',null);
  insert into auth.users(id,email,raw_user_meta_data) values(actor,'qa-teacher@example.invalid','{}');
  insert into public.profiles(user_id,status,must_change_password) values(actor,'active',false)
    on conflict(user_id) do update set status='active',must_change_password=false;
  delete from public.user_roles where user_id=actor;
  insert into public.user_roles(user_id,role) values(actor,'teacher') returning id into roleid;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  assert public.staff_can('teaching');
  begin
    perform public.issue_student_recovery('QA-B-0101','',b);
    raise exception 'teacher should be denied';
  exception when insufficient_privilege then null; end;
  insert into public.staff_assignments(role_id,level,duties,changed_by)
    values(roleid,'admin',array['registrar'],actor);
  assert public.staff_can('registrar');
  assert public.admin_set_student_password(a,'Initial-01')->>'ok'='true';
  assert public.admin_set_student_password(a,'Changed-01')->>'error'='recovery_required';
  login := public.student_login('QA-A-0101','Initial-01');
  assert login->>'ok'='true' and login->>'must_change_password'='true';
  begin
    perform public.issue_student_recovery('QA-A-0101','qa-a@example.invalid');
    raise exception 'only service may issue by email';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.role','service_role',true);
  assert public.issue_student_recovery('QA-A-0101','wrong@example.invalid') is null;
  assert public.issue_student_recovery('QA-B-0101','') is null;
  update public.students set email='QA-A@example.invalid' where id=b;
  assert public.issue_student_recovery('QA-A-0101','qa-a@example.invalid') is null;
  update public.students set email=null where id=b;
  first_code := public.issue_student_recovery('QA-A-0101','QA-A@example.invalid')->>'code';
  assert length(first_code)=32;
  assert public.issue_student_recovery('QA-A-0101','qa-a@example.invalid') is null;
  update public.student_recovery set issued_at=now()-interval '2 minutes' where student_db_id=a;
  code := public.issue_student_recovery('QA-A-0101','qa-a@example.invalid')->>'code';
  assert code <> first_code;
  assert not public.redeem_student_recovery(first_code,'Changed-02');
  assert not public.redeem_student_recovery(code,'short');
  assert not public.redeem_student_recovery(code,repeat('a',73));
  assert not public.redeem_student_recovery(repeat('0',32),'Changed-02');
  assert public.redeem_student_recovery(code,'Changed-02');
  assert not public.redeem_student_recovery(code,'Changed-03');
  assert not exists(select from public.student_sessions where student_db_id=a and not revoked);
  assert public.student_login('QA-A-0101','Initial-01')->>'ok'='false';
  login := public.student_login('qa-a@example.invalid','Changed-02');
  assert login->>'ok'='true' and login->>'must_change_password'='false';
  update public.student_recovery set issued_at=now()-interval '2 minutes' where student_db_id=a;
  code := public.issue_student_recovery('QA-A-0101','qa-a@example.invalid')->>'code';
  assert code is not null;
  update public.students set email='qa-new@example.invalid' where id=a;
  assert not public.redeem_student_recovery(code,'Changed-04');
  update public.student_recovery set issued_at=now()-interval '2 minutes' where student_db_id=a;
  assert public.issue_student_recovery('QA-A-0101','qa-new@example.invalid') is null;
  perform set_config('request.jwt.claim.role','authenticated',true);
  code := public.issue_student_recovery('QA-B-0101','',b)->>'code';
  assert exists(select from public.student_recovery where issued_by=actor and student_db_id=b);
  update public.student_recovery set expires_at=now()-interval '1 second' where student_db_id=b;
  assert not public.redeem_student_recovery(code,'Changed-05');
  code := public.issue_student_recovery('QA-B-0101','',b)->>'code';
  assert public.redeem_student_recovery(code,'Changed-06');
  assert public.student_login('QA-B-0101','Changed-06')->>'ok'='true';
  code := public.issue_student_recovery('QA-B-0101','',b)->>'code';
  update public.students set status='suspended' where id=b;
  assert public.issue_student_recovery('QA-B-0101','',b) is null;
  assert not public.redeem_student_recovery(code,'Changed-07');
  code := public.issue_student_recovery('QA-A-0101','',a)->>'code';
  assert public.student_change_password((login->>'token')::uuid,'Changed-02','Changed-08')->>'ok'='true';
  assert not public.redeem_student_recovery(code,'Changed-09');
  -- Fill both aggregate budgets with expired synthetic records.
  perform set_config('request.jwt.claim.role','service_role',true);
  update public.students set status='active',email='qa-b@example.invalid' where id=b;
  insert into public.student_recovery(student_db_id,token_hash,issued_at,expires_at,invalidated_at)
    select a,extensions.digest('qa-'||i,'sha256'),now()-interval '20 minutes',
      now()-interval '5 minutes',now() from generate_series(1,30) i;
  assert public.issue_student_recovery('QA-B-0101','qa-b@example.invalid') is null;
  update public.student_recovery set issued_at=now()-interval '2 hours' where student_db_id=a;
  insert into public.student_recovery(student_db_id,token_hash,issued_at,expires_at,invalidated_at)
    select a,extensions.digest('qa-'||i,'sha256'),now()-interval '2 hours',
      now()-interval '105 minutes',now() from generate_series(31,150) i;
  assert public.issue_student_recovery('QA-B-0101','qa-b@example.invalid') is null;
  update public.student_recovery set issued_at=now()-interval '25 hours' where student_db_id=a;
  assert public.issue_student_recovery('QA-B-0101','qa-b@example.invalid') is not null;
  raise notice 'Student recovery assertions passed';
end $$;
rollback;
