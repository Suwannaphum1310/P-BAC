-- Disposable restored database only. Run as supabase_admin with ON_ERROR_STOP.
begin;
set local plpgsql.check_asserts=on;
do $$
declare
  boss uuid:=gen_random_uuid(); hr uuid:=gen_random_uuid(); teacher uuid:=gen_random_uuid();
  uid uuid; dept uuid:=gen_random_uuid(); sid uuid; auth_token uuid; other uuid; support uuid;
  pass text; new_pass text:=gen_random_uuid()::text;
begin
  if current_database() not like 'pbac_trial%' then raise exception 'Disposable database required'; end if;
  assert not has_table_privilege('authenticated','public.password_change_events','select,insert,update,delete');
  assert not has_table_privilege('anon','public.password_change_events','select,insert,update,delete');
  assert not has_function_privilege('authenticated','public.record_staff_password_change()','execute');
  foreach uid in array array[boss,hr,teacher] loop
    insert into auth.users(id,email,raw_user_meta_data,encrypted_password)
      values(uid,uid||'@example.invalid','{}',gen_random_uuid()::text);
    update public.profiles set must_change_password=false where user_id=uid;
  end loop;
  insert into public.user_roles(user_id,role) values(boss,'admin'),(hr,'teacher'),(teacher,'teacher');
  insert into public.staff_assignments(role_id,level,duties,changed_by)
    select id,'admin',array['personnel'],boss from public.user_roles where user_id=hr;
  insert into public.departments(id,code,name) values(dept,'QA-PW','QA Password');
  foreach uid in array array[boss,hr,teacher] loop
    set local role supabase_auth_admin;
    update auth.users set encrypted_password=gen_random_uuid()::text where id=uid;
    update auth.users set encrypted_password=encrypted_password where id=uid;
    reset role;
    perform set_config('request.jwt.claim.sub',uid::text,true);
    perform set_config('request.jwt.claim.role','authenticated',true);
    set local role authenticated;
    assert (select count(*)=1 from public.my_password_changes());
    reset role;
  end loop;
  perform set_config('request.jwt.claim.sub',boss::text,true);
  pass:=public.import_students(jsonb_build_array(jsonb_build_object('code','QAPW0001','first','QA','last','Password',
    'year','1','department',dept,'email','')))#>>'{created,0,password}';
  assert pass is not null;
  select id into strict sid from public.students where student_id='QAPW0001';
  support:=(public.admin_issue_student_session(sid,'QA history privacy')->>'token')::uuid;
  assert support is not null;
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claim.role','anon',true);
  set local role anon;
  begin perform public.my_password_changes();raise exception 'anonymous';exception when insufficient_privilege then null;end;
  begin perform public.my_password_changes(support);raise exception 'assisted';exception when insufficient_privilege then null;end;
  begin perform public.student_change_password(support,pass,new_pass);raise exception 'support write';exception when insufficient_privilege then null;end;
  other:=(public.student_login('QAPW0001',pass)->>'token')::uuid;
  auth_token:=(public.student_login('QAPW0001',pass)->>'token')::uuid;
  assert auth_token is not null and other<>auth_token;
  assert public.student_change_password(auth_token,'incorrect',new_pass)->>'error'='invalid_password';
  assert public.student_change_password(auth_token,pass,'tiny')->>'error'='weak_password';
  assert public.student_change_password(auth_token,pass,pass)->>'error'='same_password';
  assert not exists(select from public.my_password_changes(auth_token));
  assert public.student_change_password(auth_token,pass,new_pass)->>'ok'='true';
  assert public.student_profile(other)->>'ok'='false';
  begin perform public.my_password_changes(other);raise exception 'old token';exception when insufficient_privilege then null;end;
  assert public.student_login('QAPW0001',pass)->>'ok'='false';
  auth_token:=(public.student_login('QAPW0001',new_pass)->>'token')::uuid;
  assert auth_token is not null;
  assert (select count(*)=1 from public.my_password_changes(auth_token));
  reset role;
end $$;
rollback;
