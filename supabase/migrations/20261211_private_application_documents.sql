-- แยกเอกสารส่วนบุคคลของผู้สมัครออกจาก bucket สาธารณะ
-- bucket `applications` ยังใช้เก็บไฟล์มีเดียสาธารณะ (ข่าว, เอกสาร, รูปโปรไฟล์)
-- ส่วนไฟล์ PII (รูปถ่าย, บัตรประชาชน, ทะเบียนบ้าน, ทรานสคริปต์,
-- ใบรับรองแพทย์, บัตรผู้ปกครอง) ย้ายมาเก็บใน bucket ส่วนตัวนี้แทน

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'application-documents',
  'application-documents',
  false,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ผู้สมัคร (ยังไม่ล็อกอิน) อัปโหลดไฟล์ได้ แต่อ่านไฟล์ไม่ได้
drop policy if exists "Applicants can upload application documents" on storage.objects;
create policy "Applicants can upload application documents"
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'application-documents');

-- เฉพาะเจ้าหน้าที่ (admin/teacher) อ่านไฟล์ได้
drop policy if exists "Staff can read application documents" on storage.objects;
create policy "Staff can read application documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'application-documents'
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  )
);

drop policy if exists "Staff can update application documents" on storage.objects;
create policy "Staff can update application documents"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'application-documents'
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  )
)
with check (
  bucket_id = 'application-documents'
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  )
);

drop policy if exists "Staff can delete application documents" on storage.objects;
create policy "Staff can delete application documents"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'application-documents'
  and (
    public.has_role(auth.uid(), 'admin')
    or public.has_role(auth.uid(), 'teacher')
  )
);
