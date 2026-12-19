# STEP 3 — ปิดช่องโหว่การแจ้งเตือนและสิทธิ์อ่านบัญชีผู้ใช้

วันที่: 7 ธันวาคม 2569
สถานะ: **แก้โค้ดเสร็จ, ต้องรัน SQL ไฟล์ที่ 5 ก่อนใช้งานจริง**

---

## 1. ปัญหาที่พบ

| # | ปัญหา | ผลกระทบ |
|---|---|---|
| 1 | `notifyAllAdmins` / `notifyAllTeachers` / `notifyAllStudents` อ่าน `user_roles` จากเบราว์เซอร์ | RLS ของ `user_roles` อนุญาตให้เห็นเฉพาะแถวของตัวเอง ทำให้แจ้งเตือนกลุ่ม **ไม่ทำงานเลย** และถ้าเปิด policy กว้างขึ้นจะรั่วรายชื่อผู้ใช้ |
| 2 | `notifications` มี policy `WITH CHECK (true)` | ใครก็แทรกการแจ้งเตือนให้ใครก็ได้ รวมถึง `anon` |
| 3 | `create_notification()` เป็น `SECURITY DEFINER` แต่ไม่มี role check | ผู้ใช้ที่ล็อกอินสามารถสร้างการแจ้งเตือนให้ผู้ใช้คนอื่นได้ |
| 4 | หน้าสมัครสาธารณะเรียก `notifyNewApplication` หลังส่งใบสมัคร | ต้องอ่าน `user_roles`/เขียน `notifications` ด้วยสิทธิ์ `anon` ซึ่งจะพังเมื่อล็อก RLS |
| 5 | `AdminUserRoles` อ่าน `user_roles` และ `profiles` ทั้งตาราง | RLS เดิมอนุญาตเฉพาะแถวของตัวเอง หน้าแอดมินจึงเห็นแค่บัญชีตัวเอง |

---

## 2. สิ่งที่แก้แล้ว

### 2.1 ฐานข้อมูล
ไฟล์: `supabase/migrations/20261206_notifications_hardening.sql`

- เพิ่ม policy ให้ **admin** อ่าน `user_roles` และ `profiles` ได้ทั้งตาราง (ยังไม่เปิดให้ `anon` หรือ `teacher`)
- ลบ policy `Service can insert notifications` ที่เปิดกว้าง
- เพิ่ม policy `Staff can insert notifications` สำหรับ `authenticated` ที่มีบทบาท `admin` หรือ `teacher`
- `revoke all on public.notifications from anon` และให้สิทธิ์ตารางเฉพาะ `authenticated`
- `revoke` ฟังก์ชัน `create_notification(...)` จาก `public`/`anon`/`authenticated` เหลือเฉพาะ `service_role`
- เพิ่ม RPC `notify_role(_role, _title, _message, _type, _link)` เป็น `SECURITY DEFINER`
  - ตรวจว่าผู้เรียกเป็น `admin` หรือ `teacher`
  - คืนจำนวนแถวที่สร้าง (0 ถ้าไม่มีสิทธิ์/ข้อมูลไม่ครบ)
  - ฝั่งเบราว์เซอร์ไม่ต้องอ่าน `user_roles` อีก

### 2.2 ฝั่งใบสมัครสาธารณะ
ไฟล์: `supabase/migrations/20261206_student_privacy.sql`

- `submit_application()` แจ้งเตือนแอดมินทั้งหมดภายในฟังก์ชันเดียวกัน (security definer)
- การแจ้งเตือนเป็น **best-effort**: ถ้าตาราง `notifications` มีปัญหา ใบสมัครยังบันทึกสำเร็จ (ใช้ nested block + `exception when others`)
- ลบการเรียก `notifyNewApplication()` ออกจาก `Register.tsx` แล้ว

### 2.3 ฝั่งหน้าเว็บ
| ไฟล์ | การแก้ |
|---|---|
| `src/utils/notifications.ts` | `notifyAll*` เรียก RPC `notify_role` แทนการอ่าน `user_roles`; ลบ `notifyNewApplication` ที่ไม่ใช้แล้ว |
| `src/pages/Register.tsx` | ลบ import และการเรียก `notifyNewApplication` |
| `src/pages/CheckApplicationStatus.tsx` | ลบ fallback `student_id_ref` ที่ไม่มีใน RPC แล้ว |
| `src/pages/teacher/TeacherSchedule.tsx` | ลบชื่ออาจารย์สมมติที่ hardcode; ใช้ชื่อจากโปรไฟล์/อีเมลแทน |
| `src/pages/admin/AdminActivities.tsx` | แก้ลิงก์ “เปิดดูหน้ากิจกรรม” จาก `/campus-life` (redirect หน้าแรก) เป็น `/activities-calendar` |
| `src/pages/About.tsx` | เปลี่ยนค่าสถิติสำรองจากตัวเลขสมมติ (5/10/6) เป็น 0 เมื่อ RPC ล้มเหลว |
| `src/pages/Grades.tsx`, `src/pages/StudentRegister.tsx` | ลบไฟล์เก่าที่ไม่ถูก route แล้วและอ่านตารางตรง เพื่อไม่ให้ถูกนำกลับมาใช้โดยไม่ตั้งใจ |
| `src/integrations/supabase/types.ts` | เพิ่มชนิดของ RPC `notify_role` |

---

## 3. ลำดับการรัน SQL

รันต่อจาก STEP 2:

1. `supabase/migrations/20261203_grade_system_numeric.sql`
2. `supabase/migrations/20261206_schema_reconciliation.sql`
3. `supabase/migrations/20261206_staff_auth_bootstrap.sql`
4. `supabase/migrations/20261206_student_privacy.sql`
5. `supabase/migrations/20261206_notifications_hardening.sql`

> ไฟล์ที่ 5 ต้องรันหลังไฟล์ที่ 4 เพราะอ้างอิง `has_role()` และตารางที่ STEP 2 สร้าง/ล็อกไว้

---

## 4. ตรวจสอบหลังรัน SQL

```sql
-- 1) anon ต้องไม่มีสิทธิ์บน notifications
select has_table_privilege('anon', 'public.notifications', 'select') as anon_read,
       has_table_privilege('anon', 'public.notifications', 'insert') as anon_insert;

-- 2) policy ของ notifications ต้องเหลือเฉพาะ authenticated
select policyname, roles, cmd
from pg_policies
where schemaname = 'public' and tablename = 'notifications';

-- 3) admin อ่าน user_roles ได้ทั้งตาราง
select policyname, roles, cmd
from pg_policies
where schemaname = 'public' and tablename = 'user_roles';

-- 4) ฟังก์ชัน notify_role ต้องไม่เปิดให้ anon
select has_function_privilege('anon', 'public.notify_role(public.app_role, text, text, text, text)', 'execute') as anon_can_notify;
```

ผลที่ต้องการ: `anon_read = false`, `anon_insert = false`, `anon_can_notify = false`

---

## 5. ทดสอบด้วยมือ

1. **สมัครใหม่** — ส่งใบสมัครจากหน้า `/register` ขณะไม่ล็อกอิน → บันทึกสำเร็จ และบัญชี admin เห็นการแจ้งเตือน “ใบสมัครใหม่”
2. **แอดมินประกาศข่าว** — เผยแพร่ข่าว → นักศึกษา/อาจารย์ได้รับการแจ้งเตือน (ถ้ามีบัญชีใน `user_roles`)
3. **อาจารย์เช็คชื่อ** — เช็คชื่อนักศึกษา → นักศึกษาได้รับการแจ้งเตือนเฉพาะคน
4. **anon ยิง RPC ตรง** — เรียก `notify_role` ด้วย publishable key → ต้องได้ error/0
5. **หน้า Admin → บัญชีและสิทธิ์** — เห็นรายการ `user_roles` และโปรไฟล์ทั้งหมด ไม่ใช่แค่ตัวเอง

---

## 6. ผลตรวจหลังแก้

| รายการ | ผล |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | ผ่าน (0 error) |
| `npm run build` | ผ่าน |
| การอ่าน `user_roles` จากฝั่ง anon | ไม่เหลือในโค้ดแจ้งเตือนแล้ว |
| `notifications` policy เปิดกว้าง | ลบแล้ว |
| ใบสมัครสาธารณะพึ่งสิทธิ์ตาราง | ไม่พึ่งแล้ว |

---

## 7. ความเสี่ยงที่ยังเหลือ

1. **Rate limit ของ `notify_role`** — ผู้ใช้ที่ล็อกอินเป็น staff สามารถกดแจ้งเตือนซ้ำ ๆ ได้ ควรเพิ่ม throttle ที่ UI หรือฐานข้อมูล
2. **การแจ้งเตือนใบสมัครเป็น best-effort** — ถ้า insert ล้มเหลวจะไม่มี log ฝั่งเซิร์ฟเวอร์ ควรเพิ่มตาราง log หากต้องการตรวจย้อนหลัง
3. **`notifications` ยังให้ผู้ใช้แก้/ลบของตัวเองได้** — เป็นพฤติกรรมที่ต้องการอยู่แล้ว
4. **`profiles` เปิดให้ admin อ่านทั้งหมด** — รวมอีเมล/เบอร์โทรของ staff ควรจำกัดเฉพาะฟิลด์ที่จำเป็นหากมีผู้ใช้บทบาท admin หลายคน
