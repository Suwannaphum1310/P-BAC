# ER Diagram — ระบบ P-BAC

สร้างจาก schema ของโปรเจกต์ (`src/integrations/supabase/types.ts`, `supabase/migrations/`, `setup_database.sql`)

> **ไฟล์แผนภาพย้ายไปที่** `C:\Users\adew8\Downloads\DFD-P-BAC\` แล้ว
> ชื่อใหม่: `ER-P-BAC-Chen.drawio` (Chen สรุป), `ER-P-BAC-Chen-Full.drawio` (Chen ละเอียดทุกคอลัมน์) และ `ER-P-BAC-Table.drawio` (ตารางละเอียด)

> **คำอธิบาย ER ฉบับย่อแบบอ่านทีละส่วน:** [`ER-SUMMARY-EXPLAINED.md`](./ER-SUMMARY-EXPLAINED.md)

มี 3 ฉบับให้ใช้ตามวัตถุประสงค์:

- **แบบ Chen Notation (สรุป)** — ใช้สอน/นำเสนอ อ่านง่าย รูปทรงสื่อความหมาย (สี่เหลี่ยม = Entity, วงรี = Attribute, สี่เหลี่ยมขนมเปียกปูน = Relationship)
- **แบบ Chen Notation (ละเอียดทุกคอลัมน์)** — แสดงทุกตาราง ทุกคอลัมน์ และทุกความสัมพันธ์ ในรูปแบบ Chen ที่อ่านความหมายได้
- **แบบตารางละเอียด** — ใช้ดูโครงสร้างจริงครบทุกตาราง/คอลัมน์ พร้อม PK/FK/UQ และ cardinality

## ไฟล์ที่ได้

| ไฟล์ | คำอธิบาย |
|---|---|
| `pbac-er-chen.drawio` | **ER Diagram แบบ Chen Notation (สรุป)** — 12 entity หลัก, 27 attribute ตัวอย่าง, 14 ความสัมพันธ์, ตัวเลข cardinality 1 : N |
| `pbac-er-chen-preview.html` | พรีวิว `pbac-er-chen.drawio` ผ่าน draw.io viewer |
| `generate-er-chen-drawio.mjs` | สคริปต์สร้าง ER แบบ Chen สรุป — รัน `node docs/er/generate-er-chen-drawio.mjs` |
| `ER-P-BAC-Chen-Full.drawio` | **ER Diagram แบบ Chen Notation (ละเอียด)** — 18 entity, 203 attribute (ทุกคอลัมน์), 20 ความสัมพันธ์ |
| `ER-P-BAC-Chen-Full-preview.html` | พรีวิว `ER-P-BAC-Chen-Full.drawio` ผ่าน draw.io viewer |
| `er-full-schema.mjs` | ข้อมูล schema ฉบับเต็ม (ตาราง/คอลัมน์/ความสัมพันธ์) ที่ใช้สร้าง ER ละเอียด |
| `generate-er-chen-full.mjs` | สคริปต์สร้าง ER แบบ Chen ละเอียด — รัน `node docs/er/generate-er-chen-full.mjs` |
| `pbac-er.drawio` | **ER Diagram ฉบับตารางละเอียด (draw.io)** — 16 ตาราง + `auth.users`, PK/FK/UQ, cardinality, สีตามโดเมน |
| `pbac-er-preview.html` | พรีวิว `pbac-er.drawio` ผ่าน draw.io viewer |
| `generate-er-drawio.mjs` | สคริปต์สร้าง ER ฉบับตาราง — รัน `node docs/er/generate-er-drawio.mjs` |

## ER แบบ Chen Notation

มี 2 ระดับ:

- **`ER-P-BAC-Chen.drawio` (สรุป)** — entity หลัก 12 ตัว, attribute เฉพาะคีย์/ฟิลด์สำคัญ, 14 ความสัมพันธ์ เหมาะกับสอนและนำเสนอ
- **`ER-P-BAC-Chen-Full.drawio` (ละเอียด)** — ครบ 18 entity (15 ตาราง live + `hero_slides` ‡ + `academic_calendar` ‡ + `auth.users`), 203 attribute (ทุกคอลัมน์), 20 ความสัมพันธ์ เหมาะกับตรวจโครงสร้างจริง

รูปทรงที่ใช้:

| รูปทรง | ความหมาย |
|---|---|
| สี่เหลี่ยมผืนผ้า | **Entity** — หนึ่งตารางในฐานข้อมูล |
| วงรี | **Attribute** — คอลัมน์ตัวอย่าง (คีย์หลักขีดเส้นใต้ + กำกับ PK) |
| สี่เหลี่ยมขนมเปียกปูน | **Relationship** — ความสัมพันธ์ระหว่าง entity |
| เส้นเชื่อม | ความสัมพันธ์ entity–attribute และ entity–relationship |
| ตัวเลข `1` / `N` บนเส้น | Cardinality ของความสัมพันธ์ |
| สี่เหลี่ยมขนมเปียกปูนเส้นประสีแดง | ความสัมพันธ์เชิงตรรกะที่ไม่มี FK จริง |

ฉบับสรุปแสดง **entity หลัก 12 ตัว** และ attribute เฉพาะคีย์/ฟิลด์สำคัญ เพื่อให้อ่านและสอนได้ง่าย
ส่วนตารางที่เหลือ (`notifications`, `application_trash`, `news`, `hero_slides`, `academic_calendar`) อยู่ในฉบับตารางละเอียดและฉบับ Chen ละเอียด

## ER แบบ Chen ละเอียด (ทุกคอลัมน์)

- **18 entity**: `profiles`, `user_roles`, `notifications`, `news`, `departments`, `teachers`, `subjects`, `rooms`, `schedule_entries`, `students`, `attendance`, `grades`, `applications`, `application_trash`, `teacher_reviews`, `hero_slides` ‡, `academic_calendar` ‡, `auth.users`
- **203 attribute**: ทุกคอลัมน์ของทุกตาราง แสดงชนิดข้อมูล, PK (ขีดเส้นใต้), FK (ขอบน้ำเงิน), UQ (ขอบเขียว)
- **20 relationship**: ครบทั้ง FK จริงและความสัมพันธ์เชิงตรรกะ (เส้นประแดง)
- วางผังเป็น 4 คอลัมน์ × 5 แถว โดยมีช่องว่าง (gutter) ระหว่างคอลัมน์สำหรับ diamond และมีเส้นทางยาวด้านบนสำหรับความสัมพันธ์ข้ามคอลัมน์
- `teacher_reviews` ยังแสดงไว้แต่กำกับว่า **เลิกใช้งาน** เพราะยังอยู่ในฐานข้อมูล live

## เปิด / แก้ไขใน draw.io

1. เปิด <https://app.diagrams.net> (หรือแอป draw.io Desktop)
2. เลือก **File → Open From → Device…** แล้วเลือกไฟล์ `.drawio` ที่ต้องการ
3. แก้ไขกล่อง เส้น และข้อความได้ตามปกติ
4. บันทึกกลับเป็นไฟล์ `.drawio` ด้วย **File → Save As → Device**

> ไฟล์ `.drawio` เป็น XML ของ draw.io โดยตรง (ไม่บีบอัด) จึงเปิดแก้ไขได้ทันที
> หากแก้สคริปต์แล้วรันใหม่ ไฟล์จะถูกเขียนทับ — ควรสำรองไฟล์ที่แก้ใน draw.io ก่อน
> ใช้ฟอนต์ `Tahoma` เพื่อให้ข้อความภาษาไทยแสดงผลครบทุกเครื่อง

## ตารางที่แสดง (ฉบับตารางละเอียด)

| โดเมน | ตาราง |
|---|---|
| ผู้ใช้และสิทธิ์ | `profiles`, `user_roles`, `notifications` |
| ข้อมูลพื้นฐานการศึกษา | `departments`, `teachers`, `subjects`, `rooms`, `schedule_entries` |
| นักศึกษาและใบสมัคร | `students`, `applications`, `application_trash` |
| การเรียนและผลการเรียน | `attendance`, `grades` |
| เนื้อหาและการสื่อสาร | `news`, `hero_slides` ‡, `academic_calendar` ‡ |
| Supabase Auth (ภายนอก) | `auth.users` |

## สรุปความสัมพันธ์หลัก

| # | ความสัมพันธ์ | ชนิด |
|---|---|---|
| 1 | `profiles.user_id` → `auth.users.id` | 1 : 1 |
| 2 | `user_roles.user_id` → `auth.users.id` | N : 1 |
| 3 | `notifications.user_id` → `auth.users.id` | N : 1 |
| 4 | `news.author_id` → `profiles.id` | N : 1 |
| 5 | `attendance.recorded_by` → `auth.users.id` | N : 0..1 |
| 6 | `teachers.department_id` → `departments.id` | N : 1 |
| 7 | `subjects.department_id` → `departments.id` | N : 0..1 |
| 8 | `schedule_entries.department_id` → `departments.id` | N : 1 |
| 9 | `students.department_id` → `departments.id` | N : 0..1 |
| 10 | `schedule_entries.teacher_id` → `teachers.id` | N : 0..1 |
| 11 | `schedule_entries.subject_id` → `subjects.id` | N : 0..1 |
| 12 | `schedule_entries.room_id` → `rooms.id` | N : 0..1 |
| 13 | `attendance.schedule_entry_id` → `schedule_entries.id` | N : 0..1 |
| 14 | `attendance.student_id` → `students.id` | N : 1 |
| 15 | `grades.student_id` → `students.id` | N : 1 |
| 16 | `grades.subject_id` → `subjects.id` | N : 1 |
| 17 | `applications` → `students` | เชิงตรรกะ (ไม่มี FK) |
| 18 | `application_trash.application_id` → `applications.id` | เชิงตรรกะ (snapshot) |
| 19 | `teacher_reviews.teacher_id` → `teachers.id` | N : 1 (ตารางเลิกใช้) |
| 20 | `teacher_reviews.student_id` → `students.id` | N : 0..1 (ตารางเลิกใช้) |

## สัญลักษณ์ (ฉบับตารางละเอียด)

- **PK** = Primary Key, **FK** = Foreign Key, **UQ** = Unique
- **เส้นทึบ** = ความสัมพันธ์ที่มี FK constraint ในฐานข้อมูล
- **เส้นประสีแดง** = ความสัมพันธ์เชิงตรรกะที่ไม่มี FK ในฐานข้อมูล
- **crow's foot** = cardinality ด้าน many; ด้าน one ใช้ขีด/วงกลม
- **†** = ฟิลด์ใหม่ที่รอรัน `supabase/migrations/20261203_grade_system_numeric.sql`
- **‡** = ตารางที่รอรัน migration (`academic_calendar`, `hero_slides`)
- สีของหัวตารางแบ่งตามโดเมน: ผู้ใช้/สิทธิ์, ข้อมูลพื้นฐานการศึกษา, นักศึกษา/ใบสมัคร, การเรียน/ผลการเรียน, เนื้อหา/การสื่อสาร

## ข้อสังเกตสำคัญ

- ตาราง `students` เวอร์ชัน live **ไม่มี** คอลัมน์ `education_level` — ระดับ ปวช./ปวส. คำนวณจาก `year` + รหัสสาขา (`-HV` หรือชื่อสาขาที่มี `(ปวส.)`)
- `subjects.credits`, `subjects.category`, `subjects.teacher_name`, `subjects.year` และฟิลด์ตัวเลขใน `grades` จะใช้งานได้หลังรัน migration `20261203_grade_system_numeric.sql`
- `academic_calendar` และ `hero_slides` มี migration แล้วแต่ยังไม่ปรากฏใน live schema (REST ตอบ 404) จึงทำเครื่องหมาย ‡ ไว้
- `applications.student_id_ref` เป็นฟิลด์เชิงตรรกะที่ใช้ใน UI เท่านั้น ไม่มีคอลัมน์จริงในตาราง จึงแสดงเป็นเส้นประไปยัง `students`
- `application_trash` เก็บ snapshot ของใบสมัครทั้งใบในคอลัมน์ `data` (JSONB) และคง `application_id` เดิมไว้เพื่อกู้คืน
- ตาราง `teacher_reviews` ถูกยกเลิกการใช้งานแล้ว จึงไม่แสดงใน ER ฉบับสรุป แต่ยังแสดงใน ER ฉบับ Chen ละเอียดและฉบับตาราง พร้อมกำกับ "เลิกใช้"
- ใน ER แบบ Chen ฉบับสรุปใช้ attribute ตัวอย่างเท่านั้น ส่วนฉบับ `ER-P-BAC-Chen-Full.drawio` แสดงทุกคอลัมน์ — ดูคอลัมน์ครบแบบตารางได้ใน `pbac-er.drawio`

## แหล่งข้อมูลหลัก

- `src/integrations/supabase/types.ts`
- `supabase/migrations/`
- `setup_database.sql`
- `docs/dfd/pbac-dfd.drawio` (แผนภาพ DFD ที่เกี่ยวข้อง)
