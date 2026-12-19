# STEP 2 — ปิดช่องโหว่ข้อมูลส่วนบุคคลนักศึกษา

วันที่: 6 ธันวาคม 2569
สถานะ: **แก้โค้ดเสร็จ, ต้องรัน SQL และ Deploy Edge Function ก่อนใช้งานจริง**

---

## 1. ปัญหาที่พบ

| # | ปัญหา | ผลกระทบ |
|---|---|---|
| 1 | ตาราง `students` และ `applications` เปิดให้ `anon` อ่านได้ | ใครมี publishable key ก็ดึงเลขบัตรประชาชน ที่อยู่ เบอร์โทร และไฟล์เอกสารได้ |
| 2 | `students.address` เก็บ JSON ที่มี `passwordHash`, `initialPassword`, `currentPassword`, `history` | รหัสผ่านนักศึกษาและประวัติรหัสผ่านรั่วทั้งหมด |
| 3 | `/check-status` แสดงรหัสนักศึกษาและรหัสผ่านเมื่อกรอกเลขบัตรประชาชน | ใครรู้เลขบัตรประชาชนของผู้อื่นก็เข้าบัญชีได้ |
| 4 | หน้าแอดมินแสดงรหัสผ่านปัจจุบันและประวัติรหัสผ่าน | รหัสผ่านถูกเปิดบนหน้าจอและคัดลอกได้ |
| 5 | `/grades` และ `/student-register` อ่าน/เขียนตารางตรง | จะพังทันทีเมื่อล็อก RLS และเป็นช่องทางซ้ำซ้อนกับพอร์ทัลนักศึกษา |

---

## 2. สิ่งที่แก้แล้ว

### 2.1 ตารางและฟังก์ชันใหม่
ไฟล์: `supabase/migrations/20261206_student_privacy.sql`

- สร้าง `public.student_credentials` เก็บเฉพาะ `password_hash` แบบ **bcrypt** (`crypt` + `gen_salt('bf', 10)`) พร้อม `must_change_password`
- สร้าง `public.student_sessions` เก็บ token แบบ UUID อายุ 30 วัน และเพิกถอนได้
- เปิด RLS ทั้งสองตาราง และ **ไม่สร้าง policy ใด ๆ** ให้ `anon`/`authenticated` อ่านตรงได้
- ย้ายรหัสผ่านเดิมจาก `students.address` และ `applications.address` เข้า `student_credentials` แล้วล้าง JSON ออก เหลือเฉพาะข้อความที่อยู่
- รองรับรหัสผ่านเดิมที่เก็บเป็น SHA-256: ตรวจสอบได้ และจะ **อัปเกรดเป็น bcrypt อัตโนมัติเมื่อเข้าสู่ระบบสำเร็จครั้งถัดไป**
- เพิ่ม RPC ฝั่งเซิร์ฟเวอร์:
  - `student_login(identifier, password)` → คืน token + ข้อมูลนักศึกษา
  - `student_profile(token)`
  - `student_update_profile(token, patch)`
  - `student_change_password(token, old, new)`
  - `student_forgot_password(student_id, verification, new)`
  - `student_logout(token)`
  - `admin_set_student_password(student_db_id, new)`
  - `admin_issue_student_session(student_db_id)`
  - `admin_student_credential_status(student_db_id)`
  - `check_application_status(id_card)` → คืนเฉพาะข้อมูลที่จำเป็น เบอร์โทรถูกปิดบางส่วน
  - `submit_application(payload)` → รับใบสมัครโดยไม่ต้องให้ anon เขียนตาราง
  - `public_identifier_role(identifier)` → ใช้แยกหน้าล็อกอินนักศึกษา/อาจารย์
  - `public_college_stats()` → ตัวเลขสถิติสาธารณะ
- ล็อก `students`/`applications` ให้เฉพาะบัญชีที่ล็อกอินและมีบทบาท `admin` หรือ `teacher` ใน `user_roles` เท่านั้นที่อ่าน/เขียน/ลบได้ (บทบาท `student` และ `anon` ทำอะไรไม่ได้)
- `revoke` สิทธิ์ตารางจาก `anon` โดยตรง และ `revoke` ฟังก์ชันช่วยเหลือภายใน (`pbac_*`) จาก `public`

### 2.2 บริการฝั่งหน้าเว็บ
ไฟล์: `src/services/studentAuthService.ts`

- ลบการแพ็ก/แกะรหัสผ่านใน `students.address` ทั้งหมด
- `login()` เรียก `student_login` และเก็บ token ลง session
- `getCurrentStudent()` รีเฟรชข้อมูลผ่าน `student_profile(token)`; ถ้า token หมดอายุ/ถูกเพิกถอน จะล้าง session
- `updateStudentProfile()` เขียนผ่าน `student_update_profile`
- `changePassword()` ใช้ `student_change_password` เมื่อมี session หรือ `student_forgot_password` เมื่อไม่มี
- `logout()` เรียก `student_logout` แล้วลบ session
- `loginAsStudent()` ใช้ `admin_issue_student_session`
- `adminUpdateCredentials()` / `adminResetPassword()` ตั้งรหัสผ่านผ่าน `admin_set_student_password` เท่านั้น
- ฟังก์ชันเดิม (`parseCredentials`, `packCredentials`, `getStudentCredentialInfo`) เหลือไว้เพื่อความเข้ากันได้ แต่คืนค่าว่างและไม่แตะรหัสผ่าน

### 2.3 หน้าเว็บที่แก้
| ไฟล์ | การแก้ |
|---|---|
| `src/pages/CheckApplicationStatus.tsx` | ใช้ `check_application_status`; ลบการ์ดรหัสผ่าน; แสดงเฉพาะรหัสนักศึกษาและเบอร์ที่ปิดบางส่วน |
| `src/pages/admin/AdminStudents.tsx` | หน้าตั้งรหัสผ่านเป็นแบบ **reset-only**; ไม่แสดง/คัดลอกรหัสผ่านหรือประวัติ; แสดงเฉพาะสถานะเข้ารหัสและเวลาอัปเดต |
| `src/pages/admin/AdminApplications.tsx` | ยังสร้างบัญชีผ่านฟังก์ชันเดิม แต่การตั้งรหัสผ่านเริ่มต้นวิ่งผ่าน RPC ใหม่; แสดงรหัสครั้งเดียวตอนสร้าง |
| `src/pages/Login.tsx` | เลิกอ่าน `students`/`applications`; ใช้ `public_identifier_role` |
| `src/pages/StudentLogin.tsx` | เลิกอ่าน `teachers`; ใช้ `public_identifier_role` |
| `src/pages/Register.tsx` | ส่งใบสมัครผ่าน `submit_application` |
| `src/pages/About.tsx` | นับสถิติผ่าน `public_college_stats`; ลบ realtime subscription ที่ฟังตาราง `students` |
| `src/contexts/AuthContext.tsx` | รีเฟรชโปรไฟล์นักศึกษาผ่าน token และบังคับออกจากระบบเมื่อ token ถูกเพิกถอน |
| `src/App.tsx` | `/grades` และ `/student-register` เปลี่ยนเป็น redirect ไป `/student-login` |
| `src/integrations/supabase/types.ts` | เพิ่มชนิดของ RPC ใหม่ทั้งหมด |

### 2.4 หน้าแอดมินสลับเป็นบัญชีนักศึกษา
- ออก token ผ่าน `admin_issue_student_session` ขณะที่ยังเป็น admin
- จากนั้น `supabase.auth.signOut()` เฉพาะ session อาจารย์ **ไม่แตะ session นักศึกษา**
- เปลี่ยนเส้นทางไป `/student`

---

## 3. สิ่งที่ต้องทำก่อนใช้งานจริง (สำคัญ)

### ขั้นที่ 0 — สำรองฐานข้อมูล
Supabase Dashboard → Database → Backups (หรือ `pg_dump`) ก่อนรัน SQL

### ขั้นที่ 1 — รัน SQL ตามลำดับ
Supabase Dashboard → SQL Editor → รันทีละไฟล์:

1. `supabase/migrations/20261203_grade_system_numeric.sql`
2. `supabase/migrations/20261206_schema_reconciliation.sql`
3. `supabase/migrations/20261206_staff_auth_bootstrap.sql`
4. `supabase/migrations/20261206_student_privacy.sql`
5. `supabase/migrations/20261206_notifications_hardening.sql`

> ไฟล์ที่ 4 ต้องรันหลังไฟล์ที่ 1–3 และควรรันในช่วงที่ไม่มีผู้ใช้งาน เพื่อให้การล้างรหัสผ่านใน `address` เกิดขึ้นครั้งเดียว
> ไฟล์ที่ 5 ต้องรันหลังไฟล์ที่ 4 (รายละเอียดใน `STEP3-NOTIFICATIONS-2026-12-07.md`)

### ขั้นที่ 2 — Deploy Edge Function
```bash
supabase functions deploy create-user
```

### ขั้นที่ 3 — สร้างผู้ดูแลระบบคนแรก
1. Authentication → Users → Add user (Email + Password + Auto Confirm)
2. SQL Editor:
```sql
select public.assign_staff_role_by_email('you@example.com', 'admin');
```
3. เข้า `/login` ด้วยบัญชีจริง

### ขั้นที่ 4 — ตรวจสอบหลังรัน SQL
```sql
-- ต้องมีข้อมูลรหัสผ่านครบทุกนักศึกษา
select count(*) as students, (select count(*) from public.student_credentials) as credentials
from public.students;

-- ต้องไม่มี address ที่เป็น JSON อีก
select id, student_id, address
from public.students
where address like '{%';

-- ต้องไม่มี policy ที่เปิดให้ anon อ่านตาราง PII
select tablename, policyname, roles
from pg_policies
where schemaname = 'public' and tablename in ('students', 'applications');

-- ต้องเห็นเฉพาะ policy ของ authenticated
select has_table_privilege('anon', 'public.students', 'select') as anon_can_read_students,
       has_table_privilege('anon', 'public.applications', 'select') as anon_can_read_applications;
```

ผลที่ต้องการ: `anon_can_read_students` และ `anon_can_read_applications` ต้องเป็น `false`

### ขั้นที่ 5 — ทดสอบด้วย publishable key
เรียก REST แบบไม่มี token:
```bash
curl "https://<project>.supabase.co/rest/v1/students?select=student_id" \
  -H "apikey: <publishable-key>"
```
ต้องได้ผลลัพธ์ว่างหรือ error 401/403 **ไม่ใช่รายชื่อนักศึกษา**

---

## 4. ผลตรวจหลังแก้

| รายการ | ผล |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | ผ่าน (0 error) |
| `npm run build` | ผ่าน |
| ค้นหา `students.address` ที่เก็บรหัสผ่าน | ไม่พบในโค้ดแล้ว |
| ค้นหาการแสดง `initialPassword`/`currentPassword` บนหน้าจอ | เหลือเฉพาะการแสดงรหัสครั้งเดียวตอนสร้างบัญชี |
| `/check-status` แสดงรหัสผ่าน | ไม่แสดงแล้ว |
| `/grades`, `/student-register` | redirect ไป `/student-login` |
| หน้า anon ที่อ่าน `students`/`applications` ตรง | ไม่เหลือแล้ว |

---

## 5. ความเสี่ยงที่ยังเหลือ

1. **Storage bucket `applications` ยังเป็น public** — ไฟล์ที่เคยอัปโหลดยังเข้าถึงได้ถ้ารู้ URL ควรเปลี่ยนเป็น private + signed URL ในขั้นถัดไป
2. **รหัสผ่าน legacy เป็น SHA-256 แบบไม่มี salt** จนกว่านักศึกษาจะล็อกอินหรือถูกตั้งรหัสใหม่ (ระบบอัปเกรดเป็น bcrypt อัตโนมัติเมื่อล็อกอินสำเร็จ)
3. **Token นักศึกษาเก็บใน localStorage** — ถ้าคอมพิวเตอร์ถูกเข้าถึง อาจถูกขโมย token ได้ ควรพิจารณา httpOnly cookie ในอนาคต
4. **ไม่มี rate limit** ที่ RPC `student_login`/`student_forgot_password` — ควรเพิ่มที่ระดับ Edge Function หรือ WAF
5. **`student_forgot_password` เปิดเผยว่ามีรหัสนักศึกษานี้หรือไม่** ผ่าน error `not_found`
6. **`must_change_password` ยังไม่ถูกบังคับใน UI** — ควรบังคับเปลี่ยนรหัสเมื่อล็อกอินครั้งแรก
7. **ข้อมูลตัวอย่าง** (นักศึกษา/ใบสมัคร/ข่าว/อาจารย์) ยังเป็นข้อมูลสมมติ ต้องลบหรือติดป้าย DEMO ก่อนเผยแพร่

---

## 6. ไฟล์ที่แก้ในรอบนี้

```
supabase/migrations/20261206_student_privacy.sql
src/services/studentAuthService.ts
src/pages/CheckApplicationStatus.tsx
src/pages/admin/AdminStudents.tsx
src/pages/admin/AdminApplications.tsx
src/pages/Login.tsx
src/pages/StudentLogin.tsx
src/pages/Register.tsx
src/pages/About.tsx
src/contexts/AuthContext.tsx
src/App.tsx
src/integrations/supabase/types.ts
```

---

## 7. วิธีทดสอบด้วยมือ

1. **นักศึกษาเดิมล็อกอินได้** — ใช้รหัสนักศึกษา + รหัสผ่านเดิม → เข้า `/student` ได้ และใน DevTools ไม่มีรหัสผ่านใน localStorage
2. **ลืมรหัสผ่าน** — ใช้รหัสนักศึกษา + อีเมลที่ลงทะเบียน หรือเลขบัตรประชาชน 13 หลัก → ตั้งรหัสใหม่ได้
3. **แอดมินรีเซ็ตรหัส** — หน้า Admin → Students → ตั้งรหัสใหม่ → ระบบไม่แสดงรหัสเดิม และ session เก่าของนักศึกษาถูกตัด
4. **ตรวจสถานะใบสมัคร** — กรอกเลขบัตรประชาชน → เห็นสถานะและรหัสนักศึกษา แต่ไม่เห็นรหัสผ่าน
5. **สมัครใหม่** — กรอกใบสมัครและอัปโหลดไฟล์ → บันทึกสำเร็จโดยไม่ต้องมีสิทธิ์ตาราง
6. **อาจารย์ล็อกอิน** — ใช้อีเมลอาจารย์ที่ไม่มีในตาราง students → เข้า `/login` ได้ปกติ
7. **นักศึกษาพยายามเข้าหน้าอาจารย์** — ใช้รหัสนักศึกษาใน `/login` → ถูกพาไป `/student-login`
8. **ตรวจ RLS** — เปิด DevTools แล้วเรียก `supabase.from('students').select()` ขณะเป็น anon → ต้องได้ error หรือค่าว่าง
