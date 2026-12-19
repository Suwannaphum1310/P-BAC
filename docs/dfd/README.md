# DFD — ระบบ P-BAC

สร้างจากการสำรวจโค้ดจริงของโปรเจกต์ (`src/`, `supabase/`, `setup_database.sql`, `electron/`)

> **ไฟล์แผนภาพหลักย้ายไปที่** `C:\Users\adew8\Downloads\DFD-P-BAC\DFD-P-BAC-6proc.drawio`
> พร้อมพรีวิว `DFD-P-BAC-6proc-preview.html` ในโฟลเดอร์เดียวกันแล้ว

## ไฟล์ที่ได้

| ไฟล์ | คำอธิบาย |
|---|---|
| `dfd-context.svg` | **Level 0 / Context Diagram** — แสดงระบบ P-BAC เป็นกระบวนการเดียวกับผู้เกี่ยวข้องภายนอก |
| `dfd-level1.svg` | **Level 1 Diagram** — แยกกระบวนการ P1–P9, ที่เก็บข้อมูล D1–D6 และกระแสข้อมูลหลัก |
| `dfd-context.mmd` | โค้ด Mermaid ของแผนภาพ Level 0 แก้ไขได้ |
| `dfd-level1.mmd` | โค้ด Mermaid ของแผนภาพ Level 1 แก้ไขได้ |
| `pbac-dfd.drawio` | **DFD ฉบับแก้ไขได้ (draw.io)** — 6 กระบวนการ, 14 แหล่งจัดเก็บข้อมูล, ผู้เกี่ยวข้องภายนอก, เส้นทางข้อมูล และคำอธิบายสัญลักษณ์ |
| `pbac-dfd-preview.html` | พรีวิว `pbac-dfd.drawio` ผ่าน draw.io viewer (เปิดใน browser) |
| `generate-drawio.mjs` | สคริปต์สร้างไฟล์ `.drawio` — รัน `node docs/dfd/generate-drawio.mjs` |
| `flows.json` | ข้อมูลโครงสร้าง (entities / processes / stores / flows) สำหรับนำไปเจนภาพด้วยเครื่องมืออื่น |

## เปิด / แก้ไขใน draw.io

1. เปิด <https://app.diagrams.net> (หรือแอป draw.io Desktop)
2. เลือก **File → Open From → Device…** แล้วเลือก `docs/dfd/pbac-dfd.drawio`
3. แก้ไขกล่อง เส้น และข้อความได้ตามปกติ
4. บันทึกกลับเป็นไฟล์ `.drawio` ด้วย **File → Save As → Device**

> `pbac-dfd.drawio` เป็น XML ของ draw.io โดยตรง (ไม่บีบอัด) จึงเปิดแก้ไขได้ทันที
> หากแก้สคริปต์แล้วรันใหม่ ไฟล์จะถูกเขียนทับ — ควรสำรองไฟล์ที่แก้ใน draw.io ก่อน
> ใช้ฟอนต์ `Tahoma` เพื่อให้ข้อความภาษาไทยแสดงผลครบทุกเครื่อง

## วิธีเปิด / นำไปใช้

- ไฟล์ `.svg` เปิดได้โดยตรงใน browser หรือโปรแกรมแก้ไขภาพเวกเตอร์
- ไฟล์ `.mmd` วางลงใน <https://mermaid.live> เพื่อแก้ไขแล้วส่งออกเป็น PNG/SVG
- ไฟล์ `flows.json` ใช้เป็น input ให้ generator/AI ในการสร้าง DFD ใหม่ได้โดยไม่ต้องอ่านโค้ดทั้ง repos

## สรุปสัญลักษณ์

**สำหรับ `pbac-dfd.drawio` (6 กระบวนการ / 14 แหล่งข้อมูล)**

- **กล่องแดง** = หน่วยงาน/ผู้ใช้ภายนอก
- **กล่องฟ้า** = กระบวนการภายใน P-BAC
- **กล่องเหลือง** = แหล่งจัดเก็บข้อมูล
- **ลูกศร** = ทิศทางข้อมูล (หัวสองทาง = อ่าน/เขียน)

**สำหรับ `dfd-context.svg` / `dfd-level1.svg` (Mermaid)**

- **กล่องเส้นประสีเทา** = ผู้เกี่ยวข้อง/ระบบภายนอก
- **สีฟ้า** = กระบวนการภายใน P-BAC
- **สีเขียว (double box)** = ที่เก็บข้อมูลถาวร (Supabase Auth/Postgres/Storage)
- **สีม่วงเส้นประ** = cache/session ใน browser
- **สีส้ม** = เส้นทางที่ใช้สิทธิ์หรืออัปโหลดไฟล์

## ข้อสังเกตสำคัญ

- React frontend เขียน/อ่าน Supabase โดยตรงเกือบทุกโดเมน ไม่มีชั้น API กลางแยกต่างหาก
- `admin` และ `teacher` ใช้ route `/dashboard/*` ร่วมกันหลายหน้า จึงจัดเป็นกลุ่มผู้ใช้ที่มีสิทธิ์บริหารจัดการเดียวกันในภาพรวม
- ข้อมูลบางโดเมนใช้ **DB-first + localStorage mirror/fallback** เช่น hero slides, academic calendar, schedule, documents
- การแจ้งเตือนมี 2 ทาง: ตาราง `notifications` โดยตรง และ feed ที่คำนวณจากตารางปฏิบัติการตาม role
- Facebook webhook เป็นเส้นทางเขียนข้อมูลข่าวจากภายนอกที่ bypass UI ปกติ และใช้ service-role ใน Edge Function

## แผนภาพที่เกี่ยวข้อง

- **ER Diagram (Chen Notation — สรุป)** — `docs/er/pbac-er-chen.drawio` (12 entity หลัก, วงรี = attribute, สี่เหลี่ยมขนมเปียกปูน = relationship)
- **ER Diagram (Chen Notation — ละเอียดทุกคอลัมน์)** — `docs/er/ER-P-BAC-Chen-Full.drawio` (18 entity, 203 attribute, 20 relationship)
- **ER Diagram (ตารางละเอียด)** — `docs/er/pbac-er.drawio` (16 ตาราง + `auth.users`, PK/FK, cardinality)
  ดูรายละเอียดและวิธีเปิดแก้ไขที่ `docs/er/README.md`

## แหล่งข้อมูลหลัก

- `src/App.tsx`, `src/contexts/`, `src/services/`, `src/pages/`
- `src/integrations/supabase/`
- `setup_database.sql`, `supabase/migrations/`, `supabase/functions/`
- `electron/main.cjs`, `electron/preload.cjs`
