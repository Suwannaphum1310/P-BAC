-- ใบรับรองแพทย์เป็นเอกสารไม่บังคับ (บังคับเฉพาะผู้สมัครที่ระบุว่ามีโรคประจำตัว)
-- แต่เดิมคอลัมน์ถูกกำหนด NOT NULL ทำให้ผู้สมัครทั่วไปส่งใบสมัครไม่สำเร็จ
alter table public.applications
  alter column medical_cert_file_url drop not null;
