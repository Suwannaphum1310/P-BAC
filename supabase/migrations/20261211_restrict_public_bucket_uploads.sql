-- จำกัดการอัปโหลดเข้า bucket สาธารณะ `applications` ให้เฉพาะผู้ใช้ที่ล็อกอินแล้ว
-- (เดิมอนุญาตให้ anon อัปโหลดไฟล์ใดก็ได้ ซึ่งเสี่ยงต่อการถูกใช้เป็นที่ฝากไฟล์)
-- ผู้สมัครใช้ bucket ส่วนตัว `application-documents` สำหรับเอกสาร PII แล้ว

drop policy if exists "Anyone can upload to applications bucket" on storage.objects;

drop policy if exists "Authenticated users can upload to applications bucket" on storage.objects;
create policy "Authenticated users can upload to applications bucket"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'applications');
