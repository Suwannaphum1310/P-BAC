// Isolated PostgreSQL in memory. No URLs, production credentials, or network clients.
// PGlite 0.6.4. The synthetic schema intentionally includes permissive legacy RLS.
// Auth, Storage and student credential RPCs are stubs; submit_application uses repo SQL.
const {PGlite}=require('@electric-sql/pglite'),assert=require('node:assert/strict'),fs=require('fs')
const root=require('node:path').resolve(__dirname,'../supabase/migrations')+'/'
const db=new PGlite()
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const q=async sql=>(await db.query(sql)).rows
const v=async sql=>Object.values((await q(sql))[0])[0]
let count=0;const eq=async(sql,val)=>{const res=await v(sql);assert.deepEqual(res,val,sql+' got '+JSON.stringify(res));count++}
async function denied(sql){await assert.rejects(q(sql),e=>['42501','23514','P0001'].includes(e.code));count++}
const as=async n=>db.exec("reset role; set role "+(n?'authenticated':'anon')+"; set app.uid='"+(n?id(n):'')+"';")
;(async()=>{
await db.exec(`
create role authenticated; create role anon;create schema auth;create schema storage;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
grant usage on schema auth,storage to authenticated,anon;
create type public.app_role as enum ('admin','teacher','student');create table public.user_roles(id uuid primary key,user_id uuid,role public.app_role);
create table public.profiles(user_id uuid,status text default 'active',must_change_password boolean default false);
alter table public.profiles enable row level security;
create table public.students(id uuid primary key,student_id text,first_name text,last_name text,department_id uuid,year int,gpa numeric,status text default 'active');
create table public.teachers(id uuid,user_id uuid,employee_code text,status text);
create table public.schedule_entries(id uuid primary key default gen_random_uuid(),day_of_week text not null check(day_of_week in ('จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์')),teacher_id uuid,department_id uuid,subject_id uuid,period_start int not null,period_span int default 1,subject_name text,teacher_name text,room_id uuid,room_name text);
create table public.grades(id uuid default gen_random_uuid(),student_id uuid,subject_id uuid,grade_letter text,grade_point numeric,credits int,semester int,academic_year int);
create table public.attendance(id uuid,student_id uuid,schedule_entry_id uuid,recorded_by uuid,check_in_time timestamp);
create table public.subjects(id uuid,code text,name text,credits int);
create table storage.objects(bucket_id text,name text);
${['news','hero_slides','documents','document_downloads','application_trash','applications','programs','academic_calendar','departments','rooms'].map(t=>'create table public.'+t+' (id uuid default gen_random_uuid(),is_published bool default true);').join('\n')}
alter table departments add column code text,add column name text;
insert into departments(id,code) values ('${id(40)}','DBT'),('${id(41)}','DBT-HV'),('${id(42)}','AUTO');
create function public.has_role(uid uuid,r public.app_role) returns bool language sql security definer as $$ select exists(select 1 from user_roles where user_id=uid and role=r) $$;
create function public.pbac_student_from_token(token uuid) returns public.students language sql security definer as $$select * from public.students where token='${id(301)}' and id='${id(30)}'$$;
${['admin_issue_student_session','admin_student_credential_status','admin_set_student_password'].map(n=>'create function public.'+n+'(uuid'+(n.includes('password')?',text':'')+") returns jsonb language sql security definer as $$select '{}'::jsonb$$;").join('\n')}
insert into user_roles values ${['admin','teacher','teacher','student','teacher'].map((r,i)=>"('"+id(i+11)+"','"+id(i+1)+"','"+r+"')").join(',')};
insert into profiles(user_id) select user_id from user_roles;
insert into teachers(id,user_id) values ('${id(20)}','${id(2)}');
insert into students(id,department_id,year) values ('${id(30)}','${id(40)}',2), ('${id(31)}','${id(40)}',1);
insert into subjects values ('${id(50)}','A','A',3),('${id(51)}','B','B',3);
insert into schedule_entries(id,day_of_week,teacher_id,department_id,subject_id,period_start) values ('${id(60)}','จันทร์','${id(20)}','${id(40)}','${id(50)}',1);
insert into grades(student_id,subject_id,grade_point) values ('${id(30)}','${id(51)}',2),('${id(31)}','${id(51)}',1);
insert into application_trash default values;insert into applications default values;insert into storage.objects values ('application-documents','test');
grant all on all tables in schema public,storage to authenticated,anon;
do $$declare t text;begin foreach t in array array['grades','attendance','applications','application_trash','user_roles','students','document_downloads','teachers','news','programs','hero_slides','academic_calendar','documents','subjects','schedule_entries','rooms','departments'] loop execute format('alter table public.%I enable row level security',t);execute format('create policy old_all on public.%I for all using(true) with check(true)',t);end loop;end$$;
alter table storage.objects enable row level security; create policy old_all on storage.objects using(true) with check(true);
`)
const original=fs.readFileSync(root+'20261206_student_privacy.sql','utf8')
const rpc=original.match(/create or replace function public\.submit_application\(_payload jsonb\)[\s\S]*?\$\$;/i)[0]
const columns=rpc.match(/insert into public\.applications \(([\s\S]*?)\) values/)[1].split(',').map(s=>s.trim())
await db.exec("alter table public.applications "+columns.map(c=>"add column "+c+" "+(c==='birth_date'?'date':c==='gpa'?'numeric':'text')).join(',')+";"+rpc)
const read=name=>fs.readFileSync(root+name,'utf8').replace(/\r\n/g,'\n')
const pre=read('../checks/staff_preflight.sql'), migration=read('20261229_staff_portal.sql')
const rollback=read('../rollback/staff_to_legacy.sql'), resume=read('../rollback/staff_resume.sql')
assert(migration.includes(pre.split('begin read only;\n')[1].split('\n\nselect')[0]))
const rejectBatch=async(sql,pattern)=>{
  await assert.rejects(db.exec(sql),pattern)
  await db.exec('rollback')
  count++
}
await rejectBatch(rollback,/Expected staff migration/)
await db.exec("update profiles set must_change_password=true where user_id='"+id(1)+"'")
await rejectBatch(pre,/No active website administrator/)
await rejectBatch(migration,/No active website administrator/)
await eq("select to_regclass('public.staff_assignments') is null",true)
await db.exec("update profiles set must_change_password=false; insert into user_roles values ('"+id(16)+"','"+id(2)+"','student')")
await rejectBatch(pre,/Duplicate base roles/)
await db.exec("delete from user_roles where id='"+id(16)+"'")
await db.exec("alter table grades rename column credits to missing")
await rejectBatch(pre,/Missing column/)
await db.exec("alter table grades rename column missing to credits")
// Check legacy encoded rows in a disposable transaction. The main run keeps
// the strict Production weekday constraint and no existing year column.
await db.exec("begin; alter table schedule_entries drop constraint schedule_entries_day_of_week_check; update schedule_entries set day_of_week='ศุกร์::y3'")
await db.exec(migration.replace(/^begin;$/m,'').replace(/^commit;$/m,''))
await eq('select year from schedule_entries',3)
await eq('select day_of_week from schedule_entries','ศุกร์')
await db.exec('rollback')
await db.exec("begin; alter table schedule_entries drop constraint schedule_entries_day_of_week_check; update schedule_entries set day_of_week='ศุกร์::y8'")
await rejectBatch(pre.replace('begin read only;', ''), /Unknown weekday or year/)
await db.exec(pre)
const post=read('../checks/staff_postflight.sql')
assert(migration.includes(post.split("begin read only;\n")[1].split("\nselect 'VERIFIED'")[0]))
// Simulate a surviving inherited grant near COMMIT and verify DDL rolls back, too.
await rejectBatch(migration.replace('-- Run inside the installation', 'grant truncate on public.news to anon;\n-- Run inside the installation'), /Unexpected table privileges/)
await eq("select to_regclass('public.staff_assignments') is null",true)
await eq("select to_regprocedure('public.admin_issue_student_session(uuid)') is not null",true)
await eq("select count(*)::int from pg_attribute where attrelid='public.schedule_entries'::regclass and attname='year'",0)
await db.exec(migration)
await db.exec(post)
await rejectBatch(migration,/already installed/)
for (const role of ['anon','authenticated']) {
  for (const privilege of ['TRUNCATE','TRIGGER','REFERENCES']) {
    await eq("select count(*)::int from pg_class where relnamespace='public'::regnamespace and relkind='r' and has_table_privilege('"+role+"',oid,'"+privilege+"')",0)
  }
}
await eq("select has_table_privilege('anon','application_trash','DELETE')",false)
await eq("select has_table_privilege('anon','grades','SELECT')",false)
await eq("select has_table_privilege('anon','attendance','SELECT')",false)
const restore=(n,years)=>"select count(*)::int from staff_restore_schedule('"+id(n)+"','"+JSON.stringify(years.map((year,i)=>({year,day_of_week:'พุธ',period_start:1+i,period_span:1})))+"')"
await as(1)
await denied("update schedule_entries set day_of_week='พุธ::y4'")
await q("update schedule_entries set year=3,day_of_week='พุธ'")
await eq('select year from schedule_entries',3)
await q("update schedule_entries set year=1,day_of_week='จันทร์'")
await eq(restore(41,[1,2]),2)
await denied(restore(41,[1,3]))
await eq("select array_agg(year order by year) from schedule_entries where department_id='"+id(41)+"'",[1,2])
await eq(restore(42,[1,2,3]),3)
await denied(restore(42,[0]))
await denied(restore(42,[4]))
await denied(restore(42,[]))
await eq("select array_agg(year order by year) from schedule_entries where department_id='"+id(42)+"'",[1,2,3])
await q("delete from schedule_entries where department_id<>'"+id(40)+"'")
await db.exec('reset role')
await eq('select year from schedule_entries',1)
await db.exec("update schedule_entries set day_of_week='จันทร์::y2'")
await eq("select day_of_week from schedule_entries",'จันทร์')
await eq('select year from schedule_entries',2)
await as(1)
const assign=(n,level,duties)=>"select staff_set_assignment('"+id(n+10)+"','"+level+"','{"+duties+"}')"
await eq("select staff_can('owner')",true)
await q(assign(2,'teacher','news,slides'))
await q(assign(3,'admin','registrar,calendar'))
await denied(assign(4,'admin','registrar'))
await denied(assign(5,'teacher','registrar'))
await denied(assign(5,'admin','owner'))
await denied("delete from user_roles where id='"+id(11)+"'")
await as(2)
await denied(restore(40,[1]))
await eq("select staff_can('news')",true)
await eq("select staff_can('slides')",true)
await eq("select staff_can('owner')",false)
await eq("select count(*)::int from application_trash",0)
await eq("select count(*)::int from user_roles",1)
await eq("select count(*)::int from staff_assignments",0)
await denied("insert into user_roles values(gen_random_uuid(),auth.uid(),'admin')")
await denied("insert into application_trash default values")
await denied(assign(2,'admin','academic'))
await denied("insert into public.staff_assignments default values")
await eq('select count(*)::int from staff_class_roster()',1)
await eq('select count(*)::int from students',0)
await eq('select count(*)::int from applications',0)
await eq('select count(*)::int from storage.objects',0)
await denied("insert into storage.objects values('applications','hero2/test')")
await q("insert into storage.objects values('applications','news/new')")
await denied("select public.admin_issue_student_session('"+id(30)+"')")
await denied("select public.internal_admin_issue_student_session('"+id(30)+"')")
await q("insert into news default values")
await denied("insert into rooms default values")
await denied("insert into applications default values")
await eq('select count(*)::int from grades',0)
const add=(s,sub)=>"insert into grades(student_id,subject_id,grade_point) values ('"+id(s)+"','"+id(sub)+"',4)"
await denied(add(31,50))
await denied(add(30,51))
await q(add(30,50))
await eq("select count(*)::int from grades",1)
await eq("select gpa::int from staff_class_roster()",3)
await q("insert into attendance(student_id,schedule_entry_id,recorded_by) values ('"+id(30)+"','"+id(60)+"','"+id(2)+"')")
await as(3)
await eq("select staff_can('registrar')",true)
await eq("select staff_can('news')",false)
await eq("select count(*)::int from applications",1)
await eq("select count(*)::int from storage.objects where bucket_id='application-documents'",1)
await eq("select count(*)::int from application_trash",1)
await q("select admin_set_student_password('"+id(30)+"','fixture')")
await denied("insert into news default values")
await as(4);await eq('select staff_portal_access()',null)
await as(null);await denied('select * from application_trash');await denied('select * from grades')
await denied("insert into applications default values")
await eq("select submit_application('{\"course\":\"fixture\",\"first_name\":\"sample\",\"last_name\":\"sample\",\"id_card\":\"fixture\"}'::jsonb)->>'ok'","true")
await eq("select count(*)::int from applications",0)
await eq("select count(*)::int from news",1)
await eq("select count(*)::int from students",0)
await denied("insert into news default values")
await denied("select * from staff_schedule()")
await denied("select student_results('"+id(300)+"')")
await eq("select jsonb_array_length(student_results('"+id(301)+"')->'grades')",2)
await eq("select jsonb_array_length(student_results('"+id(301)+"')->'attendance')",1)
await as(1)
await eq("select count(*)::int from staff_assignments",2)
await q(assign(5,'admin','personnel,academic'))
await as(5)
await denied(restore(40,[1]))
await eq("select count(*)::int from attendance where schedule_entry_id='"+id(60)+"'",1)
await eq("select count(*)::int from staff_class_roster()",2)
await eq("select count(*)::int from grades",3)
await eq("select count(*)::int from applications",0)
await denied("insert into teachers(id) values(gen_random_uuid())")
await q("insert into rooms default values")
await as(1)
await q("update user_roles set role='student' where id='"+id(15)+"'")
await eq("select count(*)::int from staff_assignments",2)
await q(assign(2,'teacher',''))
await as(2);await denied("insert into news default values")
await q("delete from grades where subject_id='"+id(50)+"'")
await eq("select gpa::int from staff_class_roster()",2)
await db.exec("reset role;update profiles set must_change_password=true where user_id='"+id(2)+"'")
await as(2);await eq('select staff_portal_access()',null)
await db.exec("reset role;update profiles set must_change_password=false where user_id='"+id(2)+"'")
await db.exec("reset role;update profiles set status='inactive' where user_id='"+id(2)+"'")
await as(2);await eq('select count(*)::int from staff_class_roster()',0)
await db.exec('reset role')
await db.exec(rollback)
await rejectBatch(rollback,/Expected staff migration/)
await eq("select to_regprocedure('public.staff_portal_access()') is null",true)
await as(1);await eq("select staff_can('owner')",true)
await as(3);await eq("select staff_can('registrar')",false)
await denied("select admin_issue_student_session('"+id(30)+"')")
await denied("select pbac_staff_rollback.staff_portal_access()")
await denied(restore(41,[1]))
await eq('select count(*)::int from applications',0)
await as(null);await denied('select * from application_trash')
await eq("select jsonb_array_length(student_results('"+id(301)+"')->'attendance')",1)
await db.exec('reset role')
await eq('select count(*)::int from staff_assignments',2)
await db.exec(resume)
await db.exec(post)
await rejectBatch(resume,/pbac_staff_rollback/)
await as(3);await eq("select staff_can('registrar')",true)
await eq('select year from schedule_entries',2)
await eq("select count(*)::int from applications",2)
await as(1)
await eq("select count(*)::int from staff_assignments",2)
await eq("select count(*)::int from grades",2)
await eq("select count(*)::int from attendance",1)
console.log('database assertions passed',count)
})().catch(e=>{console.log(e.code,e.message.slice(0,240),e.position,e.where?.slice(0,240));process.exitCode=1}).finally(()=>db.close())
