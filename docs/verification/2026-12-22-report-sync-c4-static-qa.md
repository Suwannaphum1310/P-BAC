# ซิงก์รายงานทางการ (นามสกุลอาจารย์ที่ปรึกษา) จำกัดสิทธิ์หน้า user-roles และตรวจ static QA — P-BAC Portal (22 ธันวาคม 2569)

เอกสารนี้บันทึกงานที่ดำเนินการและตรวจสอบได้จริงในวันที่ 22 ธันวาคม 2569 ระหว่างที่ Supabase ยังตอบ HTTP 402 `exceed_cached_egress_quota`:

1. ซิงก์รายงานทางการบน `E:` ให้ตรงกับไฟล์ DOCX ฉบับที่ผู้จัดทำแก้ชื่ออาจารย์ที่ปรึกษาเป็น `นาย นฤพล ผาบวิชัย` และ export PDF ใหม่จาก Microsoft Word
2. จำกัดเส้นทาง `/dashboard/user-roles` และเมนูใน AdminLayout ให้เฉพาะ admin (C4/S7) แล้ว build ผ่าน
3. ตรวจ static QA หน้า public บน dev server ด้วย Chrome headless
4. ตรวจสอบหลักฐานของประเด็น R8 (`15 Tables` ในภาพที่ 4.3 กับตารางที่ 3.4)

## 1. สถานะ Supabase (22 ธันวาคม 2569)

ตรวจเมื่อเวลา 13:50 น. (เวลาไทย; `2026-12-22T06:50:16Z`):

- `GET /auth/v1/settings` → **HTTP 402** `Service for this project is restricted due to the following violations: exceed_cached_egress_quota...`
- `GET /rest/v1/news?select=id&limit=1` → **HTTP 402** ข้อความเดียวกัน

ยังไม่สามารถล็อกอิน อ่าน/เขียนฐานข้อมูล อัปโหลด หรือทดสอบ dynamic flow จริงบน production ได้จนกว่าจะถึงรอบรีเซ็ตประมาณ 28 ธันวาคม 2569 (อาจดีเลย์) หรืออัปเกรดเป็น Pro

## 2. ซิงก์รายงานทางการบน `E:` (B1/R1)

### 2.1 ที่มาและสิ่งที่พบ

- ไฟล์ DOCX ฉบับที่ผู้จัดทำแก้ล่าสุดอยู่ใน `C:\Users\adew8\Downloads\` เมื่อ 21 ธ.ค. 2569 เวลา 15:24 น. มีข้อความหน้าปกเป็น **`นาย นฤพล ผาบวิชัย`** ครบถ้วน (ไฟล์บน `E:` ยังเป็นฉบับ 19 ธ.ค. 2569 ที่มีเพียง `นาย นฤพล`)
- ก่อนแก้ได้สำรองไฟล์บน `E:` เป็น:
  - `การพัฒนาระบบสารสนเทศและศูนย์บริการการศึกษาออนไลน์ (ฉบับทางการ-บทที่ 1-5).backup-20261222-134328.docx`
  - `การพัฒนาระบบสารสนเทศและศูนย์บริการการศึกษาออนไลน์ (ฉบับทางการ-บทที่ 1-5).backup-20261222-134328.pdf`
- คัดลอก DOCX ฉบับผู้จัดทำ (4,334,491 bytes) ไปทับไฟล์ master บน `E:` และ export PDF ใหม่ด้วย **Microsoft Word** (เปิดไฟล์แบบ read-only แล้ว `ExportAsFixedFormat(..., 17)`) จากนั้นคัดลอก PDF ไปไว้ทั้ง `E:` และ `C:\Users\adew8\Downloads\`

### 2.2 ผลตรวจไฟล์หลังซิงก์

| รายการ | ค่า |
|---|---|
| DOCX บน `E:` และ `Downloads` | 4,334,491 bytes • SHA-256 `3f9ef531a0bed5b79e0dec98a13ec7e6b87fc639288e860e6168f8219b1490c0` |
| PDF บน `E:` และ `Downloads` | 1,188,210 bytes • SHA-256 `a28fef661f933dd92b757672681fd864fe1073714ccb52f3f1a0ab26e5b85b57` |
| PDF metadata | Creator/Producer `Microsoft® Word LTSC` • สร้าง 22 ธ.ค. 2569 13:43:51 +07:00 |
| จำนวนหน้า | 50 หน้า |
| ข้อความหน้าปก | `อาจารย์ที่ปรึกษาโครงงาน นาย นฤพล ผาบวิชัย` (สีดำเหมือนเดิม) |
| สารบัญ | หน้า 4–5 เลขหน้าตรงตามเดิม (ตรวจแล้ว); ตัวจุดนำเปลี่ยนแปลงเฉพาะความกว้างจาก Word จัดรูปแบบใหม่ |
| ตาราง 4.2 | ผ่าน 13 / ไม่ผ่าน 1 (ข้อ 4) / ไม่ได้ทดสอบ 0 — ไม่ถูกแก้ |
| ตาราง 4.3 | ยังเป็นช่องว่าง 33 ช่อง — ไม่ถูกแก้ |
| ภาพและแผนภาพ | จำนวนภาพต่อหน้าตรงกับฉบับเดิมทุกหน้า (ภาพ 4.1–4.4 และ DFD ครบ) |

**การตรวจผลต่างเทียบฉบับ 19 ธ.ค. 2569:**

- เทียบข้อความทั้ง 50 หน้า: ต่างเฉพาะหน้า 1 (เพิ่มนามสกุล), หน้า 4–5 (ความกว้างจุดนำสารบัญ), หน้า 7 (ช่องว่างเพิ่ม 1 ตัวอักษร) — ไม่มีการเปลี่ยนแปลงเนื้อหาอื่น
- เทียบภาพเรนเดอร์ (100 dpi): หน้า 4–5 ต่างเฉพาะจุดนำสารบัญ; หน้าอื่นนอกจากหน้า 1 ต่างเพียง noise ของ anti-aliasing ต่ำกว่า 0.08% ของพิกเซล; หน้า 1 ต่างเฉพาะบริเวณชื่ออาจารย์
- ทดสอบ pipeline: export PDF จากสำเนา DOCX ฉบับ 19 ธ.ค. 2569 ด้วย Word แล้วเรนเดอร์ตรงกับ PDF ทางการเดิมทุกพิกเซลและข้อความตรงกันทุกหน้า (ยืนยันว่า Word รุ่นที่ติดตั้งอยู่ export ได้ถูกต้อง; ก่อนหน้านี้ Word COM แบบ invisible/minimized ค้าง จึงต้องเปิดหน้าต่าง Word ปกติ)
- ข้อควรทราบ: PDF ใหม่มี metadata `Microsoft® Word LTSC` (Word ที่ติดตั้งบนเครื่องนี้) ต่างจากไฟล์เดิมที่ระบุ `Microsoft® Word 2024` แต่ยังเป็น PDF ที่ export จาก Microsoft Word ตามข้อกำหนด

## 3. จำกัดสิทธิ์ `/dashboard/user-roles` เป็น admin-only (C4/S7)

### 3.1 การแก้โค้ด

- `src/App.tsx` — route `/dashboard/user-roles` เปลี่ยน `requiredRole={['teacher', 'admin']}` เป็น `requiredRole={['admin']}`
- `src/components/AdminLayout.tsx` — เพิ่ม flag `adminOnly: true` ให้เมนู `บัญชีอาจารย์และสิทธิ์` และกรองเมนูด้วย `role === 'admin'` ก่อนแสดงผล เพื่อให้ teacher ไม่เห็นเมนูนี้
- ตรวจความปลอดภัยฝั่งเซิร์ฟเวอร์เดิมประกอบ: RLS ของ `user_roles`/`profiles` อนุญาตให้ admin เห็นข้อมูลทั้งหมด ส่วน teacher เห็นเฉพาะของตน; Edge Function `create-teacher` ตรวจ role admin และตอบ 403 สำหรับ teacher อยู่แล้ว

### 3.2 ผลตรวจ

- `npm run build` ผ่าน (Vite 5.4.21, 3912 modules, PWA precache 121 entries 5,570.23 KiB)
- ตรวจไฟล์ build: `dist/assets/index-BhJEZOKK.js` มี `requiredRole:["admin"]` คู่กับ `/dashboard/user-roles`; `dist/assets/AdminLayout-ZhchWG2X.js` มี `adminOnly` และเมนู `บัญชีอาจารย์และสิทธิ์`
- ตรวจ dev server ด้วย Chrome headless: ผู้ใช้ที่ยังไม่ล็อกอินเปิด `/dashboard/user-roles` ถูก redirect ไปหน้า `/login` (ไม่เห็นหน้าจัดการ)
- **ยังไม่ได้ทดสอบ runtime ด้วยบัญชี teacher/admin จริง:** Supabase ยังตอบ 402 จึงล็อกอินไม่ได้ — ต้องทดสอบซ้ำ (teacher ต้องเห็นข้อความ `ไม่สามารถเข้าถึงหน้านี้ได้`, admin ใช้งานได้) หลัง Supabase ฟื้น

## 4. Static QA หน้า public บน dev server (22 ธันวาคม 2569)

รัน dev server `http://127.0.0.1:5173/` และตรวจด้วย Chrome 159 headless (`--dump-dom`, virtual time 9 วินาที) ทั้ง 15 เส้นทาง:

| เส้นทาง | ผลที่ตรวจได้ |
|---|---|
| `/` | โหลดหน้าแรกได้; มีชื่อวิทยาลัย, ข่าวสารและกิจกรรม, หลักสูตร |
| `/news` | แสดง error state `ไม่สามารถโหลดข่าวสารได้ในขณะนี้` + ปุ่ม `ลองโหลดอีกครั้ง` และแถบประกาศปิดปรับปรุงชั่วคราวจาก 402 |
| `/about` | โหลดได้; มีคลาส `bg-gold-500` ของ swatch สีทอง |
| `/courses` | โหลดได้; มีเนื้อหาหลักสูตร |
| `/register` | โหลดได้; มีข้อความสมัครเรียน |
| `/teachers` | แสดงป้าย DEMO และอีเมล `@example.com` (ข้อมูลสาธิต) |
| `/login`, `/student-login` | แสดงหน้าเข้าสู่ระบบและแถบประกาศ 402 |
| `/downloads`, `/calendar`, `/activities-calendar`, `/check-status` | โหลดได้ตามหน้าที่ |
| `/force-change-password` | แสดงหน้าเปลี่ยนรหัสผ่านพร้อมแถบประกาศ 402 (ยังไม่ล็อกอิน) |
| `/signup` | เด้งไป `/login` |
| `/dashboard/user-roles` (ไม่ล็อกอิน) | เด้งไป `/login` |

ตรวจไฟล์ตัวอย่างใบสมัครทั้ง 6 ไฟล์บน dev server: HTTP 200 `image/webp` ครบ (18,158 / 21,628 / 28,382 / 27,478 / 19,106 / 34,860 bytes) — รูปแสดงในป๊อปอัปตัวอย่าง จึงไม่ปรากฏ `<img>` ใน DOM หน้าแรกของ `/register`

## 5. ประเด็น R8: ป้าย `15 Tables` ในภาพที่ 4.3 กับตารางที่ 3.4

**ตรวจสอบแล้วพบความไม่สอดคล้องจริง:**

- ภาพที่ 4.3 ในรายงาน (`word/media/image8.jpeg` ของ DOCX) แสดงป้าย **`15 Tables`** (เดสก์ท็อป) และ **`15 ตาราง • Live`** (มือถือ) บนแดชบอร์ดผู้ดูแลระบบ
- ตารางที่ 3.4 ในรายงานอธิบายตารางข้อมูลหลัก **21 ตาราง** (`departments`, `teachers`, `students`, `subjects`, `rooms`, `schedule_entries`, `grades`, `attendance`, `applications`, `documents`, `document_downloads`, `user_roles`, `profiles`, `notifications`, `student_credentials`, `student_sessions`, `news`, `hero_slides`, `programs`, `academic_calendar`, `application_trash`)
- โค้ดแอป `src/pages/admin/AdminDashboard.tsx` บรรทัด 492 และ 564 ยัง hardcode `15 Tables` / `15 ตาราง • Live` เหมือนในภาพ
- ฝั่ง schema: `src/integrations/supabase/types.ts` มี 19 ตาราง (ยังไม่รวม `student_credentials`, `student_sessions` ที่เป็นตารางภายใน) ส่วน migrations สร้าง 21 ตารางแต่มี `teacher_reviews` ถูก drop ภายหลัง — จึงคาดว่าฐานข้อมูลจริงควรมี 20–21 ตาราง แต่ **ยังยืนยันจำนวนจริงจากโปรเจกต์ Supabase ไม่ได้เพราะ 402**

**สิ่งที่ยังไม่ทำและเหตุผล:** ยังไม่แก้ข้อความในแอปหรือภาพในรายงาน เพราะต้องยืนยันจำนวนตารางจริงจาก Supabase ก่อน (ห้ามเดา/สร้างภาพหลักฐานเทียม) และการจับภาพ Figure 4.3 ใหม่ต้องใช้บัญชี Admin ซึ่งล็อกอินไม่ได้ขณะ 402 — แนะนำให้ตรวจจำนวนตารางจริงหลัง 28 ธ.ค. 2569 แล้วจึงอัปเดตป้ายในแอป + จับภาพ Figure 4.3 ใหม่ (หรือปรับคำอธิบายในรายงานให้ตรงกัน) ก่อนส่งเล่ม

## 6. งานที่ยังติดอยู่

- Supabase 402: ล็อกอินจริง, dynamic flow, offload สื่อ, ตรวจ egress หลังรีเซ็ต
- ทดสอบ runtime C4 ด้วยบัญชี teacher/admin จริง
- R8: ยืนยันจำนวนตารางจริง + แก้ภาพ 4.3/คำอธิบาย
- งานรายงานที่ต้องใช้ข้อมูลจริง: ตาราง 4.2 ข้อ 4, ตาราง 4.3 (33 ช่อง), การอนุมัติขนาดตัวอย่าง 4→10, Google Doc, ลงนามเล่มสุดท้าย
- เอกสารนำเสนอและรายงานส่วนอื่นไม่ถูกแก้ไขในการทำงานรอบนี้; รายงานมีการซิงก์เฉพาะชื่ออาจารย์ที่ปรึกษาตามไฟล์ที่ผู้จัดทำแก้ไว้แล้วเท่านั้น

## 7. ไฟล์อ้างอิง

- `docs/verification/REMAINING-TASKS-CHECKLIST-20261217.md` (อัปเดตสถานะ 22 ธ.ค. 2569)
- `docs/verification/เอกสารเช็คงานคงค้างและคู่มือผู้ปฏิบัติงาน-P-BAC-20261222.docx` / `.pdf`
- `docs/verification/SHA256SUMS-20261222.txt`
- `src/App.tsx`, `src/components/AdminLayout.tsx`
- รายงานทางการบน `E:` และสำเนาใน `C:\Users\adew8\Downloads\`

## 8. เอกสารกฎหมายฉบับร่าง (23 ธันวาคม 2569)

- สร้าง `docs/legal/TERMS-OF-USE-DRAFT-20261223.md` และ `docs/legal/PRIVACY-POLICY-DRAFT-20261223.md` โดยระบุสถานะ **ฉบับร่าง 0.1 เพื่อรอการอนุมัติ** ชัดเจนทั้งสองฉบับ ยังไม่ใช่หน้าเว็บและยังไม่ประกาศใช้ทางการ
- เนื้อหาอิงฟังก์ชันที่ตรวจในซอร์สโค้ดจริง: แบบฟอร์มสมัครและไฟล์แนบ, `submit_application` / `check_application_status`, Student Portal และ `studentAuthService`, ระบบอาจารย์/ผู้ดูแล, RLS และ bucket `application-documents` (private) / `applications` (public), Local Storage และบริการภายนอกที่มีอยู่ในโค้ด
- ตรวจสอบแล้วไม่พบอักขระปนภาษาผิดปกติในไฟล์ร่างทั้งสอง (สคริปต์ตรวจ Unicode นอกช่วงไทย/ละติน/เครื่องหมายมาตรฐาน)
- **ยังต้องยืนยันก่อนประกาศใช้:** ช่องทางติดต่อทางการ (Footer ใช้ `pbac.college@gmail.com` / `089-552-6658` แต่หน้าต่าง PDPA เดิมใน `/register` ใช้ `p.bac.2024@gmail.com` / `089-4204315`), เจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล (DPO), ระยะเวลาเก็บรักษาข้อมูลผู้สมัคร/บุคลากร, ฐานทางกฎหมายและถ้อยคำทางกฎหมาย, แนวปฏิบัติผู้เยาว์ และการอนุมัติจากผู้บริหารวิทยาลัย
- **ยังไม่แก้เนื้อหาหน้าเดิม:** หน้าต่าง PDPA เดิมใน `/register` ยังใช้ข้อมูลติดต่อชุดเดิม จนกว่าวิทยาลัยยืนยันเนื้อหาและช่องทางติดต่อทางการ

## 9. หน้าเว็บตัวอย่าง legal/sitemap แบบ static (23 ธันวาคม 2569)

- เพิ่มหน้า static 3 เส้นทางใน `src/App.tsx` (lazy-loaded):
  - `/privacy-policy` → `src/pages/PrivacyPolicyPage.tsx`
  - `/terms-of-use` → `src/pages/TermsOfUsePage.tsx`
  - `/sitemap` → `src/pages/SitemapPage.tsx`
- ใช้ `src/components/LegalDraftLayout.tsx` เป็นกรอบร่วม (Header/Footer/BackToTop/MessengerButton, แถบสถานะฉบับร่าง, แท็บสลับหน้า legal/sitemap) และไม่มีคำสั่งเรียก Supabase ในหน้าเหล่านี้ จึงเปิดได้แม้ Supabase ติด 402
- อัปเดตลิงก์ใน `src/components/Footer.tsx` จาก `#privacy`, `#terms`, `#sitemap` เป็น React Router Link ไปยัง `/privacy-policy`, `/terms-of-use`, `/sitemap`
- เพิ่ม 3 เส้นทางใน `scripts/generate-pages-routes.mjs` สำหรับ deep link บน GitHub Pages; รันแล้วสร้าง **59 static route entries + 404.html** และตรวจพบ `dist/privacy-policy/index.html`, `dist/terms-of-use/index.html`, `dist/sitemap/index.html`
- หน้า `/privacy-policy` แสดง 13 หัวข้อ, `/terms-of-use` แสดง 17 หัวข้อ, `/sitemap` แสดง 4 กลุ่มเส้นทาง (สาธารณะ, รับสมัคร/นักศึกษา, เอกสาร/ประกาศ, พื้นที่ต้องเข้าสู่ระบบ) โดยระบุว่าเป็น static sitemap จาก `src/App.tsx` และไม่ดึงข้อมูลจากฐานข้อมูล
- ทุกหน้ามีป้าย **ฉบับร่าง 0.1 • ตัวอย่างเพื่อรอการอนุมัติ** / **Draft Preview** ชัดเจน และคงจุดที่ยังต้องยืนยัน (ช่องทางติดต่อ, DPO, ระยะเวลาเก็บรักษา, ข้อกฎหมาย) ไว้ครบ
- ผลตรวจ local:
  - `npx tsc --noEmit` ผ่าน (exit 0)
  - `npm run build` ผ่าน (PWA precache 126 entries, 5,674.00 KiB)
  - Chrome headless ตรวจทั้ง 3 เส้นทาง: H1/หัวข้อถูกต้อง, Footer ทั้ง 3 ลิงก์ชี้ไป path จริง, พบข้อความสถานะฉบับร่าง, ไม่พบหน้า 404, ไม่มี runtime exception
  - ตรวจภาพหน้าจอ desktop (light/dark) และ mobile แล้วแสดงผลปกติ
- **Production ตรวจแล้วผ่าน:** หลัง push commit `3ab7f33` (workflow run `51290993018` completed success) ตรวจ direct URL `https://suwannaphum1310.github.io/P-BAC/privacy-policy/`, `/terms-of-use/`, `/sitemap/` ได้ HTTP 200; Chrome headless พบ H1 และจำนวนหัวข้อ 13/17/4 ถูกต้อง, Footer href เป็น `/P-BAC/privacy-policy`, `/P-BAC/terms-of-use`, `/P-BAC/sitemap`, มีป้ายฉบับร่าง/ตัวอย่างครบ และไม่มี 404 หรือ runtime exception
