-- Disposable local copy only. All fixtures are rolled back.
begin;
set local plpgsql.check_asserts=on;
do $$
declare
  boss uuid:=gen_random_uuid(); hr uuid:=gen_random_uuid(); peer uuid:=gen_random_uuid();
  t uuid:=gen_random_uuid(); x uuid:=gen_random_uuid(); d uuid:=gen_random_uuid();
  tid uuid; xid uuid; ticket uuid; item jsonb; bad record; a uuid;
begin
  if current_database() not like 'pbac_trial%' then raise exception 'Disposable copy required'; end if;
  assert not has_function_privilege('authenticated','manage_teacher_account(uuid,text,uuid,uuid,jsonb)','execute');
  assert not has_function_privilege('anon','teacher_account_history(integer)','execute');
  assert not has_function_privilege('authenticated','finish_teacher_reset(uuid,uuid,boolean)','execute');
  assert has_function_privilege('service_role','manage_teacher_account(uuid,text,uuid,uuid,jsonb)','execute');
  assert not has_table_privilege('authenticated','teacher_account_events','select,insert,update,delete');
  foreach a in array array[boss,hr,peer,t] loop
    insert into auth.users(id,email,created_at,raw_user_meta_data) values(a,a||'@example.invalid',now(),'{}');
  end loop;
  update public.profiles set must_change_password=false where user_id in(boss,hr,peer);
  insert into public.user_roles(user_id,role) values(boss,'admin'),(hr,'teacher'),(peer,'teacher');
  insert into public.staff_assignments(role_id,level,duties,changed_by)
    select id,'admin',array[case when user_id=hr then 'personnel' else 'registrar' end],boss
    from public.user_roles where user_id in(hr,peer);
  insert into public.departments(id,code,name) values(d,'QA-HR','QA HR');
  insert into public.teachers(user_id,name,email) select u,'QA',u||'@example.invalid' from unnest(array[boss,hr,peer]) u;
  perform set_config('request.jwt.claim.sub',hr::text,true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  item:=jsonb_build_object('code','HR-QA1','first','Test','last','Teacher','department',d,'email',x||'@example.invalid');
  assert public.roster_check('teacher',jsonb_build_array(item))='[null]'::jsonb;
  assert public.roster_check('teacher',jsonb_build_array(item,item))->>0 is not null;
  begin perform public.roster_check('student','[]'); raise exception 'student';exception when insufficient_privilege then null; end;
  begin update public.teachers set name='Changed' where user_id=peer; raise exception 'peer';exception when insufficient_privilege then null;end;
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claim.role','service_role',true);
  insert into auth.users(id,email,created_at,raw_user_meta_data) values(x,x||'@example.invalid',now(),'{}');
  set local role service_role;
  tid:=(public.manage_teacher_account(hr,'create',t,null,jsonb_build_object('name','Test Teacher','email',t||'@example.invalid','department_id',d))#>>'{teacher,id}')::uuid;
  xid:=(public.manage_teacher_account(hr,'import',x,null,jsonb_build_object('name','Imported Teacher','email',x||'@example.invalid','employee_code','HR-QA1','department_id',d))#>>'{teacher,id}')::uuid;
  reset role;
  assert tid is not null and xid is not null and public.personnel_teacher(t) and public.personnel_teacher(x);
  assert (select must_change_password from public.profiles where user_id=t);
  update public.profiles set must_change_password=false where user_id in(t,x);
  set local role service_role;
  for bad in select * from (values
    (hr,'suspend',hr,tid),(hr,'reset_password',boss,tid),(hr,'activate',t,tid),
    (hr,'suspend',peer,(select id from public.teachers where user_id=peer)),
    (peer,'suspend',t,tid),(t,'suspend',x,xid),(hr,'set_role',t,tid),(hr,'reset_password',x,tid)
  ) v(actor,op,target,link) loop
    begin perform public.manage_teacher_account(bad.actor,bad.op,bad.target,bad.link,'{}');
      raise exception 'Unexpected access %',bad.op; exception when insufficient_privilege then null;end;
  end loop;
  ticket:=(public.manage_teacher_account(hr,'reset_password',t,tid,'{}')->>'event')::uuid;
  reset role;
  begin update public.user_roles set role='admin' where user_id=t;
    raise exception 'Promotion allowed';exception when raise_exception then if sqlerrm<>'Reset in progress' then raise;end if;end;
  begin perform public.finish_teacher_reset(ticket,boss,true);raise exception 'wrong actor';exception when no_data_found then null;end;
  set local role service_role;
  perform public.finish_teacher_reset(ticket,hr,true);
  reset role;
  assert (select must_change_password from public.profiles where user_id=t);
  ticket:=(public.manage_teacher_account(hr,'reset_password',x,xid,'{}')->>'event')::uuid;
  perform public.finish_teacher_reset(ticket,hr,false);
  assert (select not must_change_password from public.profiles where user_id=x);
  perform public.manage_teacher_account(hr,'suspend',t,tid,'{}');
  assert (select status='inactive' from public.profiles where user_id=t);
  begin perform public.manage_teacher_account(hr,'reset_password',t,tid,'{}');raise exception 'inactive';exception when insufficient_privilege then null;end;
  perform public.manage_teacher_account(boss,'activate',t,tid,'{}');
  perform set_config('request.jwt.claim.role','authenticated',true);
  perform set_config('request.jwt.claim.sub',hr::text,true);
  set local role authenticated;
  assert public.roster_check('teacher',jsonb_build_array(item))->>0 is not null;
  begin perform public.manage_teacher_account(hr,'suspend',x,xid,'{}');raise exception 'direct write';exception when insufficient_privilege then null;end;
  assert public.personnel_directory() @> jsonb_build_array(jsonb_build_object('id',tid));
  assert jsonb_array_length(public.teacher_account_history())=5;
  assert public.teacher_account_history() @> '[{"operation":"reset_password","outcome":"failed"}]';
  assert public.teacher_account_history()::text not like '%@example.invalid%';
  perform set_config('request.jwt.claim.sub',boss::text,true);
  assert jsonb_array_length(public.teacher_account_history())>=6;
  perform set_config('request.jwt.claim.sub',peer::text,true);
  begin perform public.teacher_account_history();raise exception 'history';exception when insufficient_privilege then null;end;
  begin perform public.personnel_directory();raise exception 'directory';exception when insufficient_privilege then null;end;
  reset role;
end $$;
rollback;
