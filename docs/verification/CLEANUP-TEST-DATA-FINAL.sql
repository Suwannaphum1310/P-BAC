-- ============================================================================
-- P-BAC Portal : ลบข้อมูลทดสอบ 3 รายการ (ฉบับ commit ครั้งเดียว)
-- วันที่: 2026-12-08
--
-- ขอบเขตที่ยืนยันจากฐานข้อมูลจริง:
--   1) นักศึกษา  ELEC269876  นายออฟติมัส ไพรม์
--   2) ใบสมัคร   นายกระหรี่ปะ เเรด   โทร 0555555555
--   3) ใบสมัคร   นายออฟติมัส ไพรม์    โทร 098-765-432
--
-- สคริปต์จะหยุดทันที (ไม่ลบอะไรเลย) ถ้าจำนวนที่พบไม่ตรงกับ 1 นักศึกษา + 2 ใบสมัคร
-- เมื่อสำเร็จจะแสดง JSON ของใบสมัครที่ลบ พร้อม path ไฟล์ใน Storage
-- ============================================================================

begin;

create temp table _del_students as
select id, student_id, first_name, last_name
from public.students
where student_id = 'ELEC269876';

create temp table _del_apps as
select id, prefix, first_name, last_name, phone,
       photo_url, id_card_file_url, house_reg_file_url,
       transcript_file_url, medical_cert_file_url, parent_id_file_url
from public.applications
where regexp_replace(coalesce(phone, ''), '\D', '', 'g')
        in ('0555555555', '098765432', '0987654321')
   or (coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%ออฟติมัส%'
   or (coalesce(first_name, '') || ' ' || coalesce(last_name, '')) ilike '%กระหรี่ปะ%';

-- ถ้าจำนวนไม่ตรง ให้ abort ทั้ง transaction
do $$
begin
  if (select count(*) from _del_students) <> 1 then
    raise exception 'ยกเลิก: พบนักศึกษา % แถว (ต้องเป็น 1)', (select count(*) from _del_students);
  end if;
  if (select count(*) from _del_apps) <> 2 then
    raise exception 'ยกเลิก: พบใบสมัคร % แถว (ต้องเป็น 2)', (select count(*) from _del_apps);
  end if;
end $$;

-- 1) ข้อมูลลูกที่อ้างถึงนักศึกษา
delete from public.attendance
where student_id in (select id from _del_students);

delete from public.grades
where student_id in (select id from _del_students);

delete from public.student_sessions
where student_db_id in (select id from _del_students);

delete from public.student_credentials
where student_db_id in (select id from _del_students);

-- 2) ถังขยะใบสมัคร (ถ้ามี)
delete from public.application_trash
where application_id in (select id from _del_apps);

-- 3) ตัวนักศึกษาและใบสมัคร
delete from public.students
where id in (select id from _del_students);

delete from public.applications
where id in (select id from _del_apps);

-- 4) แถวทดสอบที่ค้างใน document_downloads
delete from public.document_downloads
where document_id = '00000000-0000-0000-0000-000000000000';

-- 5) แจ้งเตือนที่อ้างชื่อข้อมูลทดสอบ (ถ้ามี)
delete from public.notifications
where message ilike '%ออฟติมัส%'
   or message ilike '%กระหรี่ปะ%';

-- ผลลัพธ์: จำนวนคงเหลือ + path ไฟล์ที่ต้องไปลบใน Storage
select jsonb_pretty(jsonb_build_object(
  'students_left', (select count(*) from public.students),
  'applications_left', (select count(*) from public.applications),
  'deleted_applications', (
    select jsonb_agg(jsonb_build_object(
      'name', prefix || first_name || ' ' || last_name,
      'phone', phone,
      'files', jsonb_strip_nulls(jsonb_build_object(
        'photo', nullif(case when photo_url like 'http%' then split_part(photo_url, '/applications/', 2) else photo_url end, ''),
        'id_card', nullif(case when id_card_file_url like 'http%' then split_part(id_card_file_url, '/applications/', 2) else id_card_file_url end, ''),
        'house_reg', nullif(case when house_reg_file_url like 'http%' then split_part(house_reg_file_url, '/applications/', 2) else house_reg_file_url end, ''),
        'transcript', nullif(case when transcript_file_url like 'http%' then split_part(transcript_file_url, '/applications/', 2) else transcript_file_url end, ''),
        'medical_cert', nullif(case when medical_cert_file_url like 'http%' then split_part(medical_cert_file_url, '/applications/', 2) else medical_cert_file_url end, ''),
        'parent_id', nullif(case when parent_id_file_url like 'http%' then split_part(parent_id_file_url, '/applications/', 2) else parent_id_file_url end, '')
      ))
    ))
    from _del_apps
  )
)) as cleanup_result;

commit;
