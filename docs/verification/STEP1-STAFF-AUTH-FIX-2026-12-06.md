# STEP 1 — ปิดช่องโหว่การเข้าสู่ระบบอาจารย์/ผู้ดูแลระบบ

วันที่: 6 ธันวาคม 2569
สถานะ: **แก้โค้ดเสร็จ, ต้องตั้งค่าบัญชีจริงก่อนใช้งาน**

---

## 1. สิ่งที่แก้แล้ว

### 1.1 ลบการเข้าสู่ระบบแบบไม่ตรวจรหัสผ่าน
ไฟล์: `src/pages/Login.tsx`

- ลบฟังก์ชัน `loginWithDemoSession()` และการเรียกใช้ทั้งหมด
- ลบเงื่อนไขที่ให้สิทธิ์ admin จากคำในอีเมล (`admin`, `suwannaphum`, `yuri`)
- ลบบทบาท teacher อัตโนมัติจาก `@pbac.ac.th` หรือคำว่า `teacher`
- ลบ fallback ที่พยายามสร้าง session เมื่อเกิด error
- บทบาทผู้ใช้ต้องมาจาก `user_roles` ผ่าน `signIn()` เท่านั้น
- ถ้าบัญชีไม่มีบทบาท teacher/admin จะถูก sign out พร้อมข้อความแจ้ง

### 1.2 ลบการเดาบทบาทจากอีเมลทั้งระบบ
ไฟล์:
- `src/components/ProtectedRoute.tsx`
- `src/components/RoleBasedRedirect.tsx`
- `src/contexts/AuthContext.tsx`
- `src/contexts/NotificationContext.tsx`

- `ProtectedRoute` ใช้ `role` จาก AuthContext ตรง ๆ (admin เป็น superuser ได้ตามเดิม)
- `RoleBasedRedirect` ไม่ดูอีเมลแล้ว
- `fetchUserRole()` อ่านจาก `user_roles` เท่านั้น ไม่มี fallback จากอีเมล
- `fetchProfile()` ไม่ตั้งตำแหน่ง "ผู้ดูแลระบบ" จากชื่ออีเมล
- การแจ้งเตือนใช้ `role` จาก AuthContext เท่านั้น

### 1.3 ปิดการกู้ session อาจารย์จาก localStorage
ไฟล์: `src/contexts/AuthContext.tsx`

- ลบบล็อกที่สร้าง `user`/`role` จาก `pbac_teacher_session` โดยไม่ตรวจ Supabase session
- ทุกครั้งที่โหลดแอป จะลบ `pbac_teacher_session` เก่าทิ้ง
- อาจารย์/แอดมินต้องมี Supabase Auth session จริงเท่านั้น

### 1.4 ลบสิทธิ์พิเศษจากชื่ออาจารย์
ไฟล์:
- `src/pages/teacher/TeacherStudents.tsx`
- `src/pages/teacher/TeacherAttendance.tsx`
- `src/pages/teacher/TeacherDashboard.tsx`

ลบเงื่อนไข `Yuri` / `3289744` / `suwannaphum` ที่เคยสลับชื่อเป็น "อาจารย์สุวรรณภูมิ ทองคำ" และลบชื่ออาจารย์สมมติที่เป็นค่าเริ่มต้น

### 1.5 ข้อความไม่เป็นทางการ
ลบข้อความ "ห้ามเด็ดขาด!" ออกจาก toast ในหน้า Login และ StudentLogin

### 1.6 ไฟล์ SQL สำหรับตั้งสิทธิ์ครั้งแรก
ไฟล์: `supabase/migrations/20261206_staff_auth_bootstrap.sql`

สร้างฟังก์ชัน `public.assign_staff_role_by_email(email, role)` สำหรับกำหนด admin/teacher ให้บัญชี Supabase Auth ที่มีอยู่ โดยจำกัดสิทธิ์ให้เรียกได้เฉพาะ service_role/postgres (anon เรียกไม่ได้)

### 1.7 เลิกเก็บข้อมูลรับรองใน `teachers.bio`
ไฟล์: `src/services/teacherAuthService.ts`

- ลบการเขียน `passwordHash`, `initialPassword`, `currentPassword` และประวัติรหัสผ่านลง `bio` ทั้งหมด
- ลบบัญชีสำรองใน `localStorage` (`pbac_teacher_account_*`) ที่เคยใช้กู้รหัสผ่าน
- การสร้าง/รีเซ็ตรหัสผ่าน/เปลี่ยนบทบาท/ลบบัญชี เรียกผ่าน Edge Function `create-user` ที่ตรวจว่า ผู้เรียกเป็น admin จาก `user_roles`
- Edge Function เปลี่ยนรหัสผ่านจริงใน Supabase Auth และลบบัญชี Auth จริงเมื่อถอนสิทธิ์
- `bio` เดิมที่ยังมี marker `<!--PBAC_AUTH:...-->` จะถูกตัดออกเมื่อมีการแก้ไขบัญชีครั้งถัดไป และหน้าแสดงประวัติอาจารย์ตัด marker ทิ้งอยู่แล้ว

### 1.8 หน้าจัดการบัญชีอาจารย์ใช้ `user_roles` เป็นแหล่งความจริง
ไฟล์: `src/pages/admin/AdminUserRoles.tsx`

- สถานะ "มีบัญชี/ยังไม่มีบัญชี" ดูจากอีเมลที่ผูกกับ Role ใน `user_roles` ไม่ได้อ่าน marker จาก `bio`
- ไม่แสดงรหัสผ่านเดิมหรือประวัติรหัสผ่านบนหน้าจออีก
- การเปลี่ยน Role และถอนสิทธิ์ทำงานกับ Supabase Auth จริง

---

## 2. สิ่งที่ต้องทำก่อนใช้งาน (สำคัญ)

หลังแก้โค้ดนี้ **บัญชีเดิมที่เข้าแบบ demo จะใช้ไม่ได้แล้ว** ต้องตั้งค่าครั้งแรกดังนี้:

### ขั้นที่ 0 — Deploy Edge Function
Edge Function `create-user` ต้องถูก deploy ขึ้น Supabase โครงการจริง:

```bash
supabase functions deploy create-user
```

และต้องมี secret `SUPABASE_SERVICE_ROLE_KEY` อยู่ใน environment ของ Supabase (ปกติมีให้อัตโนมัติในโปรเจกต์ Supabase)

### ขั้นที่ 1 — สร้างผู้ใช้ใน Supabase
Supabase Dashboard → **Authentication** → **Users** → **Add user**

- Email: อีเมลผู้ดูแลระบบ
- Password: รหัสผ่านที่ต้องการ
- เปิด **Auto Confirm User** (หรือกดยืนยันอีเมล)

### ขั้นที่ 2 — กำหนดบทบาท
Supabase Dashboard → **SQL Editor** → รัน:

```sql
select public.assign_staff_role_by_email('you@example.com', 'admin');
```

ถ้าต้องการเพิ่มอาจารย์:

```sql
select public.assign_staff_role_by_email('teacher@example.com', 'teacher');
```

### ขั้นที่ 3 — เข้าสู่ระบบ
เข้า `/login` ด้วยอีเมลและรหัสผ่านจริง ระบบจะพาไป `/dashboard`

> ต้องรันไฟล์ `20261206_staff_auth_bootstrap.sql` ใน SQL Editor ก่อน จึงจะเรียกฟังก์ชันได้

---

## 3. ผลตรวจหลังแก้

| รายการ | ผล |
|---|---|
| `npm run build` | ผ่าน |
| `npx tsc --noEmit` | ผ่าน (0 error) |
| ค้นหา `loginWithDemoSession` | ไม่พบ |
| ค้นหาเงื่อนไข role จากอีเมล | ไม่พบในเส้นทาง auth แล้ว |
| ค้นหา `passwordHash`/`currentPassword` ใน `teachers.bio` | ไม่มีการเขียนแล้ว |
| การกู้ session จาก `pbac_teacher_session` | ถูกลบทุกครั้งที่โหลด |

### 3.1 Error เดิมที่แก้เพิ่ม
- `src/pages/admin/AdminApplications.tsx` — ปรับชนิดข้อมูลก่อนย้ายใบสมัครลงถังขยะ
- `src/pages/admin/AdminSubjects.tsx` — ระบุชนิด `Subject[]` ให้ตรงกับข้อมูลจากฐานข้อมูล

---

## 4. สิ่งที่ยังไม่ได้แก้ (ต้องทำในขั้นถัดไป)

### 4.1 RLS และข้อมูลส่วนบุคคล
ยังไม่ได้รัน RLS เพราะระบบนักศึกษาและหน้าใบสมัครยังพึ่งการอ่านตารางแบบ public:
- `applications` เปิดให้ anon อ่านเลขบัตรประชาชน/ที่อยู่/ไฟล์เอกสาร
- `students` เปิดให้ anon อ่านอีเมล/เบอร์/ที่อยู่/วันเกิด
- รหัสนักศึกษาและรหัสผ่านถูกเก็บใน `students.address`
- หน้า `/check-status` แสดงรหัสผ่านนักศึกษาเมื่อกรอกเลขบัตรประชาชน

ถ้าล็อกตารางทันที ระบบนักศึกษาจะใช้งานไม่ได้ ต้องย้ายนักศึกษาไปใช้ Supabase Auth และทำ RPC สำหรับตรวจสถานะก่อน

### 4.2 ข้อมูลรับรองเก่าที่ค้างใน `teachers.bio`
โค้ดใหม่ไม่เขียนข้อมูลรับรองลง `bio` แล้ว แต่แถวเก่าที่เคยมี marker อาจยังค้างอยู่ในฐานข้อมูล ควรล้างด้วย SQL ครั้งเดียว:

```sql
update public.teachers
set bio = nullif(trim(regexp_replace(coalesce(bio, ''), '\s*<!--PBAC_AUTH:[\s\S]*?-->\s*', '', 'g')), '')
where bio like '%<!--PBAC_AUTH:%';
```

### 4.3 Session นักศึกษา
`studentAuthService` ยังเก็บ session ใน localStorage และเชื่อถือได้จากการแก้ค่า — ต้องย้ายไป Supabase Auth เช่นกัน

### 4.4 ข้อมูลตัวอย่าง
ชื่ออาจารย์ ข่าว นักศึกษา และใบสมัครยังเป็นข้อมูลสมมติ ต้องลบหรือติดป้าย DEMO

---

## 5. ไฟล์ที่แก้ในรอบนี้

```
src/pages/Login.tsx
src/pages/StudentLogin.tsx
src/components/ProtectedRoute.tsx
src/components/RoleBasedRedirect.tsx
src/contexts/AuthContext.tsx
src/contexts/NotificationContext.tsx
src/pages/teacher/TeacherStudents.tsx
src/pages/teacher/TeacherAttendance.tsx
src/pages/teacher/TeacherDashboard.tsx
src/pages/admin/AdminUserRoles.tsx
src/pages/admin/AdminApplications.tsx
src/pages/admin/AdminSubjects.tsx
src/services/teacherAuthService.ts
supabase/functions/create-user/index.ts
supabase/migrations/20261206_staff_auth_bootstrap.sql
```

---

## 6. วิธีทดสอบว่าได้ผล

1. เปิดหน้า `/login` แล้วกรอก `admin` + รหัสอะไรก็ได้ → ต้อง **ไม่** เข้า dashboard
2. กรอกอีเมลที่มีคำว่า `admin` แต่ไม่มีบัญชีจริง → ต้องขึ้น "อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง"
3. สร้างบัญชีจริง + กำหนด role admin → เข้า dashboard ได้
4. ลบบัญชีออกจาก `user_roles` แล้ว login ใหม่ → ต้องถูกปฏิเสธ
5. เปิด DevTools → Application → ลบ `pbac_teacher_session` → refresh → ต้องยังอยู่ในระบบเพราะมี Supabase session (ไม่ใช่เพราะ localStorage)
