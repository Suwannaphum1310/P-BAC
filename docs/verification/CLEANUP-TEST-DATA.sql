-- ============================================================================
-- P-BAC Portal : ล้างข้อมูลทดสอบ (ฉบับร่างเพื่อตรวจก่อนรัน)
-- วันที่ร่าง: 2026-12-08
--
-- วิธีใช้
--   1) รัน STEP 1 เพื่อดู Foreign Key ทั้งหมดที่อ้างถึง students/applications
--   2) รัน STEP 2 เพื่อดูรายชื่อที่จะถูกลบ (ยังไม่ลบ)
--   3) ตรวจรายชื่อกับ STEP 3 แล้วรันทั้งบล็อก STEP 4
--      ค่าเริ่มต้นจบด้วย ROLLBACK เพื่อไม่ให้ลบจริง
--   4) เมื่อตรวจผลแล้ว เปลี่ยน ROLLBACK เป็น COMMIT แล้วรันอีกครั้ง
--
-- หมายเหตุ: การลบแถวในฐานข้อมูลไม่ลบไฟล์ใน Storage
--          ต้องลบไฟล์ของใบสมัครที่ถูกลบผ่าน Dashboard/API แยกต่างหาก
-- ============================================================================


-- ----------------------------------------------------------------------------
-- STEP 1 : ดูตาราง/คอลัมน์ที่อ้างถึง students และ applications
-- ----------------------------------------------------------------------------
select
  tc.table_schema,
  tc.table_name,
  kcu.column_name,
  ccu.table_name  as referenced_table,
  rc.delete_rule
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on kcu.constraint_name = tc.constraint_name
 and kcu.constraint_schema = tc.constraint_schema
join information_schema.referential_constraints rc
  on rc.constraint_name = tc.constraint_name
 and rc.constraint_schema = tc.constraint_schema
join information_schema.constraint_column_usage ccu
  on ccu.constraint_name = rc.unique_constraint_name
 and ccu.constraint_schema = rc.unique_constraint_schema
where tc.constraint_type = 'FOREIGN KEY'
  and ccu.table_name in ('students', 'applications')
order by tc.table_name, kcu.column_name;


-- ----------------------------------------------------------------------------
-- STEP 2 : รายชื่อนักศึกษา/ใบสมัครที่เข้าเงื่อนไขข้อมูลทดสอบ
-- ----------------------------------------------------------------------------
select id, student_id, first_name, last_name, phone, created_at
from public.students
where regexp_replace(coalesce(phone, ''), '\D', '', 'g') in ('0555555555', '0987654321')
   or (coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%ออฟติมัส%'
   or (coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%กระหรี่ปะ%'
order by created_at;

select id, prefix, first_name, last_name, phone, status, created_at
from public.applications
where regexp_replace(coalesce(phone, ''), '\D', '', 'g') in ('0555555555', '0987654321')
   or (coalesce(prefix, '') || ' ' || coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%ออฟติมัส%'
   or (coalesce(prefix, '') || ' ' || coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%กระหรี่ปะ%'
order by created_at;


-- ----------------------------------------------------------------------------
-- STEP 3 : ไฟล์แนบของใบสมัครที่จะลบ (เก็บ path ไว้ลบใน Storage)
-- ----------------------------------------------------------------------------
select id,
       photo_url,
       id_card_file_url,
       house_reg_file_url,
       transcript_file_url,
       medical_cert_file_url,
       parent_id_file_url
from public.applications
where regexp_replace(coalesce(phone, ''), '\D', '', 'g') in ('0555555555', '0987654321')
   or (coalesce(prefix, '') || ' ' || coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%ออฟติมัส%'
   or (coalesce(prefix, '') || ' ' || coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%กระหรี่ปะ%'
order by created_at;


-- ----------------------------------------------------------------------------
-- STEP 4 : ลบแบบมี transaction (ค่าเริ่มต้น = ROLLBACK)
-- ----------------------------------------------------------------------------
begin;

create temp table _del_students on commit drop as
select id
from public.students
where regexp_replace(coalesce(phone, ''), '\D', '', 'g') in ('0555555555', '0987654321')
   or (coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%ออฟติมัส%'
   or (coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%กระหรี่ปะ%';

create temp table _del_applications on commit drop as
select id
from public.applications
where regexp_replace(coalesce(phone, ''), '\D', '', 'g') in ('0555555555', '0987654321')
   or (coalesce(prefix, '') || ' ' || coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%ออฟติมัส%'
   or (coalesce(prefix, '') || ' ' || coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%กระหรี่ปะ%';

-- ตรวจจำนวนก่อนลบ
select 'students' as target, count(*) from _del_students
union all
select 'applications', count(*) from _del_applications;

-- ลบข้อมูลที่อ้างถึงนักศึกษา (ถ้ามี)
delete from public.attendance
where student_id in (select id from _del_students);

delete from public.grades
where student_id in (select id from _del_students);

delete from public.student_sessions
where student_db_id in (select id from _del_students);

delete from public.student_credentials
where student_db_id in (select id from _del_students);

delete from public.students
where id in (select id from _del_students);

-- ลบใบสมัคร
delete from public.applications
where id in (select id from _del_applications);

-- ตรวจผลหลังลบ (ภายใน transaction)
select 'students_left' as metric, count(*) from public.students
union all
select 'applications_left', count(*) from public.applications;

-- ค่าเริ่มต้น: ย้อนกลับทั้งหมด
-- เมื่อตรวจแล้วว่าเฉพาะข้อมูลทดสอบถูกลบจริง ให้เปลี่ยนเป็น COMMIT
rollback;
-- commit;


-- ----------------------------------------------------------------------------
-- STEP 5 : ลบแถวทดสอบที่ค้างใน document_downloads (ทำแยกได้)
-- ----------------------------------------------------------------------------
-- delete from public.document_downloads
-- where document_id = '00000000-0000-0000-0000-000000000000';
