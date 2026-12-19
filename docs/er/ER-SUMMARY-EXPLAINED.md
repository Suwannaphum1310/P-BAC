# ER ฉบับย่อ (Chen Notation) — ระบบ P-BAC

เอกสารนี้อธิบายแผนภาพ **“ER ฉบับย่อ”** ในไฟล์ `pbac-dfd ตัวหลัก.drawio` (หน้า `ER ฉบับย่อ`) ว่าองค์ประกอบแต่ละส่วนคืออะไร เชื่อมกันอย่างไร และระบบทำงานร่วมกันอย่างไร

> ฉบับย่อมี **12 entity**, **27 attribute ตัวอย่าง** และ **14 relationship**  
> ใช้สำหรับสอน / นำเสนอ / ทำความเข้าใจภาพรวม ไม่ใช่ schema สำหรับสร้างฐานข้อมูลโดยตรง  
> รายละเอียดทุกตารางและทุกคอลัมน์อยู่ใน ER ฉบับเต็มและ ER ฉบับตาราง

---

## 1. อ่านแผนภาพอย่างไร

| รูปทรง | ความหมาย | ในฐานข้อมูลจริง |
|---|---|---|
| สี่เหลี่ยมผืนผ้า | **Entity** | หนึ่งตาราง |
| วงรี | **Attribute** | หนึ่งคอลัมน์ (ฉบับย่อแสดงเฉพาะคีย์/ฟิลด์สำคัญ) |
| สี่เหลี่ยมขนมเปียกปูน | **Relationship** | ความสัมพันธ์ระหว่างตาราง |
| เส้นทึบ | ความสัมพันธ์ปกติที่มี FK ในฐานข้อมูล | Foreign Key |
| เส้นประสีแดง | ความสัมพันธ์เชิงตรรกะที่ไม่มี FK จริง | ความสัมพันธ์ระดับ business/UI |
| ตัวเลข `1` / `N` บนเส้น | Cardinality | หนึ่งต่อหนึ่ง หรือ หนึ่งต่อหลาย |
| ชื่อที่มีขีดเส้นใต้ | Primary Key (PK) | คีย์หลักของตาราง |
| ข้อความใต้ชื่อ diamond | FK ที่ใช้เชื่อม | เช่น `department_id` |

**หลักอ่าน cardinality**

- `1 : 1` — ระเบียนหนึ่งจับคู่กับอีกระเบียนหนึ่งเท่านั้น
- `1 : N` — ระเบียนหนึ่ง (ฝั่ง `1`) มีได้หลายระเบียน (ฝั่ง `N`)
- ตัวเลขจะอยู่บนเส้นระหว่าง entity กับ diamond ตามฝั่งของ entity นั้น

---

## 2. Entity ทั้ง 12 ตัว

| # | Entity ในแผนภาพ | ตารางจริง | หมายถึง | Attribute ที่แสดง | บทบาท |
|---|---|---|---|---|---|
| 1 | **USER** | `auth.users` | ผู้ใช้ระบบ | `user_id` (PK), `email` | บัญชีกลางจาก Supabase Auth ใช้ยืนยันตัวตน |
| 2 | **PROFILE** | `profiles` | โปรไฟล์ผู้ใช้ | `profile_id` (PK), `full_name` | ข้อมูลส่วนตัวที่ผูกกับบัญชีผู้ใช้ |
| 3 | **ROLE** | `user_roles` | สิทธิ์การใช้งาน | `role_id` (PK), `role` | บทบาท เช่น admin, teacher, student |
| 4 | **DEPARTMENT** | `departments` | สาขาวิชา | `department_id` (PK), `code`, `name` | ข้อมูลพื้นฐานของสาขา |
| 5 | **TEACHER** | `teachers` | อาจารย์ | `teacher_id` (PK), `name` | อาจารย์ผู้สอน/ดูแลรายวิชา |
| 6 | **SUBJECT** | `subjects` | รายวิชา | `subject_id` (PK), `code`, `credits` | วิชาที่เปิดสอน |
| 7 | **STUDENT** | `students` | นักศึกษา | `student_id` (PK), `first_name`, `year` | ข้อมูลนักศึกษาและชั้นปี |
| 8 | **ROOM** | `rooms` | ห้องเรียน | `room_id` (PK), `name` | ห้องที่ใช้จัดคาบเรียน |
| 9 | **SCHEDULE** | `schedule_entries` | ตารางเรียน / คาบเรียน | `schedule_id` (PK), `day/period` | คาบเรียนหนึ่งรายการ |
| 10 | **ATTENDANCE** | `attendance` | การเข้าเรียน | `attendance_id` (PK), `status` | การเช็กชื่อ/สถานะเข้าเรียน |
| 11 | **GRADE** | `grades` | ผลการเรียน | `grade_id` (PK), `score` | คะแนนของนักศึกษาในรายวิชา |
| 12 | **APPLICATION** | `applications` | ใบสมัครเรียน | `application_id` (PK), `status` | ใบสมัครก่อนเป็นนักศึกษา |

> **หมายเหตุเรื่องชื่อ** — แผนภาพใช้ชื่อแบบ Chen ที่อ่านง่าย เช่น `USER`, `ROLE`, `SCHEDULE` แต่ตารางจริงใช้ `auth.users`, `user_roles`, `schedule_entries` ตามลำดับ

### Attribute ในฉบับย่อคืออะไร

วงรีแต่ละใบคือ “ตัวอย่างคอลัมน์” ที่สำคัญต่อการอธิบายความสัมพันธ์ ไม่ได้แสดงทุกคอลัมน์ เช่น

- `USER` แสดง `user_id` (PK) และ `email`
- `PROFILE` แสดง `profile_id` (PK) และ `full_name`
- `ROLE` แสดง `role_id` (PK) และ `role`
- `DEPARTMENT` แสดง `department_id` (PK), `code`, `name`
- `TEACHER` แสดง `teacher_id` (PK), `name`
- `SUBJECT` แสดง `subject_id` (PK), `code`, `credits`
- `STUDENT` แสดง `student_id` (PK), `first_name`, `year`
- `ROOM` แสดง `room_id` (PK), `name`
- `SCHEDULE` แสดง `schedule_id` (PK), `day/period`
- `ATTENDANCE` แสดง `attendance_id` (PK), `status`
- `GRADE` แสดง `grade_id` (PK), `score`
- `APPLICATION` แสดง `application_id` (PK), `status`

คอลัมน์อื่น เช่น `created_at`, `updated_at`, ที่อยู่, เบอร์โทร, รายละเอียดวิชา ฯลฯ ดูได้ใน ER ฉบับเต็ม

### ความหมายของ Attribute สำคัญ

| Attribute | ความหมาย |
|---|---|
| `user_id`, `profile_id`, `role_id`, `department_id`, `teacher_id`, `subject_id`, `student_id`, `room_id`, `schedule_id`, `attendance_id`, `grade_id`, `application_id` | Primary Key (PK) ของแต่ละ entity ใช้ระบุระเบียนนั้น ๆ |
| `email` | อีเมลสำหรับเข้าสู่ระบบ/ติดต่อ |
| `full_name`, `name`, `first_name` | ชื่อของโปรไฟล์/อาจารย์/นักศึกษา |
| `role` | บทบาท เช่น admin, teacher, student |
| `code` | รหัสอ้างอิงของสาขาวิชาหรือรายวิชา |
| `credits` | จำนวนหน่วยกิตของรายวิชา |
| `year` | ชั้นปีของนักศึกษา |
| `day/period` | วันและคาบเรียนของตารางเรียน |
| `status` | สถานะ เช่น สถานะการเข้าเรียนหรือสถานะใบสมัคร |
| `score` | คะแนนผลการเรียน |

---

## 3. Relationship ทั้ง 14 เส้น

| # | Relationship | จาก (1) | ไป (N) | Cardinality | FK / ตัวเชื่อม | ความหมาย |
|---|---|---|---|---|---|---|
| 1 | `has` | USER | PROFILE | 1 : 1 | `profiles.user_id` | ผู้ใช้หนึ่งคนมีโปรไฟล์หนึ่งรายการ |
| 2 | `assigned` | USER | ROLE | 1 : N | `user_roles.user_id` | ผู้ใช้หนึ่งคนมีได้หลายบทบาท |
| 3 | `has` | DEPARTMENT | TEACHER | 1 : N | `teachers.department_id` | สาขาหนึ่งมีอาจารย์หลายคน |
| 4 | `has` | DEPARTMENT | STUDENT | 1 : N | `students.department_id` | สาขาหนึ่งมีนักศึกษาหลายคน |
| 5 | `offers` | DEPARTMENT | SUBJECT | 1 : N | `subjects.department_id` | สาขาหนึ่งเปิดสอนหลายวิชา |
| 6 | `manages` | DEPARTMENT | SCHEDULE | 1 : N | `schedule_entries.department_id` | สาขาหนึ่งจัดการตารางเรียนหลายคาบ |
| 7 | `teaches` | TEACHER | SCHEDULE | 1 : N | `schedule_entries.teacher_id` | อาจารย์หนึ่งคนสอนได้หลายคาบ |
| 8 | `scheduled` | SUBJECT | SCHEDULE | 1 : N | `schedule_entries.subject_id` | วิชาหนึ่งถูกจัดได้หลายคาบ |
| 9 | `hosts` | ROOM | SCHEDULE | 1 : N | `schedule_entries.room_id` | ห้องหนึ่งรองรับได้หลายคาบ |
| 10 | `attends` | STUDENT | ATTENDANCE | 1 : N | `attendance.student_id` | นักศึกษาหนึ่งคนมีหลายรายการเช็กชื่อ |
| 11 | `records` | SCHEDULE | ATTENDANCE | 1 : N | `attendance.schedule_entry_id` | คาบหนึ่งมีรายการเช็กชื่อได้หลายคน |
| 12 | `receives` | STUDENT | GRADE | 1 : N | `grades.student_id` | นักศึกษาหนึ่งคนมีหลายคะแนน |
| 13 | `assessed` | SUBJECT | GRADE | 1 : N | `grades.subject_id` | วิชาหนึ่งมีคะแนนของหลายคน |
| 14 | `becomes` | APPLICATION | STUDENT | 1 : 1 | `applications.student_id_ref` (เชิงตรรกะ) | ใบสมัครหนึ่งใบกลายเป็นนักศึกษาหนึ่งคน |

> **เส้นประสีแดง `becomes`** — เป็นความสัมพันธ์เชิงตรรกะ (logical link) ที่ไม่มี FK จริงในฐานข้อมูล ใช้สื่อขั้นตอน “ใบสมัคร → นักศึกษา” ในระดับ business/UI เท่านั้น

---

## 4. แผนที่การเชื่อมต่อแบบเร็ว

```text
USER 1 ─── 1 PROFILE
USER 1 ─── N ROLE

DEPARTMENT 1 ─── N TEACHER
DEPARTMENT 1 ─── N STUDENT
DEPARTMENT 1 ─── N SUBJECT
DEPARTMENT 1 ─── N SCHEDULE

TEACHER 1 ─── N SCHEDULE
SUBJECT 1 ─── N SCHEDULE
ROOM    1 ─── N SCHEDULE

STUDENT 1 ─── N ATTENDANCE
SCHEDULE 1 ─── N ATTENDANCE

STUDENT 1 ─── N GRADE
SUBJECT 1 ─── N GRADE

APPLICATION 1 ─── 1 STUDENT   (logical, no FK)
```

> USER ไม่ได้เชื่อมกับ SCHEDULE โดยตรงในแผนภาพ — USER เชื่อมกับ PROFILE/ROLE ส่วน SCHEDULE อยู่ภายใต้ DEPARTMENT, TEACHER, SUBJECT และ ROOM

---

## 5. ระบบทำงานอย่างไร (ลำดับการไหลของข้อมูล)

### 5.1 ผู้ใช้และสิทธิ์

1. ผู้ใช้สมัคร/เข้าสู่ระบบผ่าน Supabase Auth → เกิดระเบียนใน `auth.users` (USER)
2. ระบบสร้างโปรไฟล์ใน `profiles` (PROFILE) แบบ **1 : 1** ผ่าน `user_id`
3. ผู้ดูแลกำหนดบทบาทใน `user_roles` (ROLE) แบบ **1 : N** — หนึ่งคนมีหลาย role ได้
4. บทบาทถูกใช้ตัดสินสิทธิ์การเข้าถึงเมนู/ฟังก์ชัน เช่น admin จัดการข้อมูล, teacher บันทึกคะแนน, student ดูผล

### 5.2 ข้อมูลพื้นฐานการศึกษา

1. สร้างสาขาวิชา (DEPARTMENT) พร้อมรหัสและชื่อ
2. ผูกอาจารย์ (TEACHER) เข้ากับสาขา → หนึ่งสาขามีหลายอาจารย์
3. ผูกนักศึกษา (STUDENT) เข้ากับสาขา → หนึ่งสาขามีหลายนักศึกษา
4. เปิดรายวิชา (SUBJECT) ภายใต้สาขา → หนึ่งสาขาเปิดได้หลายวิชา
5. กำหนดห้องเรียน (ROOM) ที่ใช้จัดการเรียนการสอน

### 5.3 การจัดตารางเรียน

`SCHEDULE` คือ “คาบเรียนหนึ่งคาบ” ที่รวมข้อมูลหลายมิติเข้าด้วยกัน:

- สาขาวิชา (DEPARTMENT) — `manages`
- อาจารย์ผู้สอน (TEACHER) — `teaches`
- รายวิชา (SUBJECT) — `scheduled`
- ห้องเรียน (ROOM) — `hosts`
- วัน/คาบ (attribute `day/period`)

ดังนั้นหนึ่งคาบเรียนจึงตอบได้ว่า **ใครสอน วิชาอะไร ที่ห้องไหน เมื่อไร และอยู่ในความดูแลของสาขาใด**

### 5.4 การเข้าเรียน

1. นักศึกษา (STUDENT) หนึ่งคนมีรายการเช็กชื่อได้หลายรายการ → `attends`
2. คาบเรียน (SCHEDULE) หนึ่งคาบมีรายการเช็กชื่อของนักศึกษาได้หลายคน → `records`
3. แต่ละรายการใน `ATTENDANCE` เก็บ `status` เช่น มา / ขาด / สาย
4. ข้อมูลนี้ใช้คำนวณอัตราการเข้าเรียนรายบุคคล รายวิชา หรือรายคาบ

### 5.5 ผลการเรียน

1. นักศึกษา (STUDENT) หนึ่งคนมีคะแนนได้หลายรายการ → `receives`
2. รายวิชา (SUBJECT) หนึ่งวิชามีคะแนนของนักศึกษาได้หลายคน → `assessed`
3. แต่ละรายการใน `GRADE` เก็บ `score`
4. ข้อมูลนี้ใช้สรุปผลการเรียน/GPA และรายงานผลรายวิชา

### 5.6 ใบสมัคร → นักศึกษา

1. ผู้สมัครส่งใบสมัคร → เกิดระเบียนใน `APPLICATION` พร้อม `status`
2. เมื่ออนุมัติ ระบบจะสร้างข้อมูลใน `STUDENT`
3. ความสัมพันธ์ `becomes` แสดงการแปลงสถานะนี้แบบ **1 : 1**
4. เส้นนี้เป็น **logical link** ไม่มี FK จริง ดังนั้นฐานข้อมูลไม่ได้บังคับความสัมพันธ์นี้ด้วย constraint — เป็นหน้าที่ของ logic ในแอป

---

## 6. ตัวอย่างเส้นทางข้อมูลตั้งแต่ต้นจนจบ

```text
ผู้สมัคร
  └─ APPLICATION (application_id, status)
        └─ becomes (1:1, logical)
              └─ STUDENT (student_id, first_name, year)
                    ├─ attends ──> ATTENDANCE (attendance_id, status)
                    │                  ▲
                    │                  └─ records ── SCHEDULE
                    └─ receives ─> GRADE (grade_id, score)
                                       ▲
                                       └─ assessed ── SUBJECT

DEPARTMENT
  ├─ has ──> TEACHER
  ├─ has ──> STUDENT
  ├─ offers ──> SUBJECT
  └─ manages ──> SCHEDULE
                    ▲
                    ├─ teaches ── TEACHER
                    ├─ scheduled ── SUBJECT
                    └─ hosts ── ROOM
```

**คำถามที่ระบบตอบได้จากโครงสร้างนี้**

- นักศึกษาคนนี้อยู่สาขาไหน ชั้นปีอะไร
- วิชานี้เปิดโดยสาขาไหน มีกี่หน่วยกิต
- คาบนี้ใครสอน วิชาอะไร ห้องไหน วัน/คาบใด
- นักศึกษาคนนี้เข้าเรียนครบไหม ขาดกี่ครั้ง
- นักศึกษาคนนี้ได้คะแนนวิชาอะไรบ้าง
- อาจารย์คนนี้สอนกี่คาบ/กี่วิชา
- ใบสมัครใบนี้กลายเป็นนักศึกษาหรือยัง

---

## 7. ข้อควรรู้เกี่ยวกับฉบับย่อ

1. **ไม่แสดงทุกคอลัมน์** — ฉบับย่อเลือกเฉพาะ PK และฟิลด์สำคัญ เพื่อให้อ่านง่าย
2. **ไม่แสดงทุกตาราง** — ตารางเหล่านี้อยู่ในฉบับเต็ม/ฉบับตาราง:
   - `notifications` (การแจ้งเตือน)
   - `news` (ข่าวสาร)
   - `application_trash` (ถังขยะใบสมัคร)
   - `hero_slides` ‡ (สไลด์หน้าแรก — รอ migration)
   - `academic_calendar` ‡ (ปฏิทินการศึกษา — รอ migration)
   - `teacher_reviews` (รีวิวอาจารย์ — เลิกใช้งานแล้วแต่ยังอยู่ในฐานข้อมูล live)
3. **`becomes` เป็น logical link** — ไม่มี FK จริง จึงไม่ถูกบังคับด้วยฐานข้อมูล
4. **ชื่อ entity เป็นชื่อเชิงแนวคิด** — ตารางจริงอาจชื่อต่างกัน เช่น `ROLE` = `user_roles`, `SCHEDULE` = `schedule_entries`
5. **บางคอลัมน์รอ migration** — เช่น `subjects.credits` และฟิลด์ตัวเลขใน `grades` จะใช้งานได้หลังรัน `20261203_grade_system_numeric.sql`
6. **ใช้ฉบับไหนเมื่อไร**
   - สอน/นำเสนอ → ฉบับย่อ (ไฟล์นี้)
   - ตรวจทุกคอลัมน์/ทุกความสัมพันธ์ → ER ฉบับเต็ม
   - ดูโครงสร้างจริงแบบตาราง พร้อม PK/FK/UQ → ER ฉบับตาราง

---

## 8. เปิดและแก้ไขแผนภาพ

1. เปิด <https://app.diagrams.net> หรือแอป draw.io Desktop
2. เลือก **File → Open From → Device…**
3. เลือกไฟล์ `pbac-dfd ตัวหลัก.drawio`
4. เลือกหน้า **ER ฉบับย่อ**
5. แก้ไขกล่อง/เส้น/ข้อความได้ตามปกติ แล้วบันทึกกลับเป็น `.drawio`

> ไฟล์นี้เป็น XML ของ draw.io โดยตรง (ไม่บีบอัด) จึงแก้ไขได้ทันที  
> ใช้ฟอนต์ `Tahoma` เพื่อให้ข้อความภาษาไทยแสดงผลครบทุกเครื่อง

---

### สรุปสั้น ๆ

ER ฉบับย่อเล่าเรื่องระบบ P-BAC ผ่าน 4 กลุ่มหลัก:

1. **ใครเข้าใช้ระบบ** — USER, PROFILE, ROLE
2. **ข้อมูลการศึกษา** — DEPARTMENT, TEACHER, SUBJECT, STUDENT, ROOM
3. **การเรียนการสอน** — SCHEDULE, ATTENDANCE, GRADE
4. **การรับสมัคร** — APPLICATION → STUDENT (logical link)

ทุกเส้นมีความหมายว่า “หนึ่งฝั่งมีได้กี่รายการ” และทุกตารางเชื่อมกันด้วยคีย์ เช่น `department_id`, `student_id`, `subject_id`, `schedule_entry_id` ทำให้ระบบสามารถตอบคำถามเรื่องตารางเรียน การเข้าเรียน และผลการเรียนได้ครบวงจร
