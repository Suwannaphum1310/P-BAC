# บันทึกผลตรวจ production — P-BAC Portal (20 ธันวาคม 2569)

## ข้อมูลการเผยแพร่

- **Production URL:** https://suwannaphum1310.github.io/P-BAC/ (GitHub Pages project site, HTTPS enforced)
- **Repository:** https://github.com/Suwannaphum1310/P-BAC (public, branch `main`)
- **Commits ด้านเว็บที่ push ในรอบนี้ (ไม่ force push, คง commit README เดิม `b01a512`):**
  - `da5ac04aadcd02f5af24b60b71c7c52511346cf9` — feat: complete P-BAC portal, admin controls, PWA and verification docs
  - `8b000a46f5ea7127032078ddfd186ea4fb9c8a9e` — feat: add sub-path deployment support and GitHub Pages workflow
  - `f45f391427958e7709802c97e8736aa5aa98bd74` — fix: generate static route entries for GitHub Pages deep links
  - `36303165b52595513b40bb9281066f9bf219fbdd` — docs: record production verification and update checklist (20 Dec 2026)
  - `ab65f9995c6205dd7271c5ebee988da707651e27` — fix: prevent Supabase cached egress quota exhaustion (pushes/deploys 20 ธ.ค. 2569 ~15:53 น.; workflow run `50604256621` สำเร็จ)
- **GitHub Pages:** เปิดใช้งานเมื่อ 20 ธ.ค. 2569 ประมาณ 00:49 น. (เวลาไทย) `build_type = workflow`, `https_enforced = true`, `html_url = https://suwannaphum1310.github.io/P-BAC/`
- **Workflow:** `.github/workflows/deploy-pages.yml` (trigger: push `main`, `workflow_dispatch`; Node 22, `npm ci`, `npx tsc --noEmit`, `npm run build` ด้วย `VITE_BASE_PATH=/P-BAC/`, `node scripts/generate-pages-routes.mjs`, upload/deploy Pages artifact)
  - Run `50519741518` (commit `8b000a4`): success — build job และ deploy job สำเร็จทุกขั้นตอน
  - Run `50520305498` (commit `f45f391`): success — build job และ deploy job สำเร็จทุกขั้นตอน

## การตรวจ build ในเครื่องพัฒนา

- `npx tsc --noEmit`: ผ่าน (ไม่มี error)
- `npm run build` (base `/`): ผ่าน
- `VITE_BASE_PATH=/P-BAC/ npm run build`: ผ่าน; `dist/index.html` อ้าง `/P-BAC/assets/...`, manifest/icons อยู่ใต้ `/P-BAC/`, `sw.js` มี `navigateFallback` เป็น `/P-BAC/index.html`
- `node scripts/generate-pages-routes.mjs`: สร้าง static route entries 56 เส้นทาง และ `404.html` สำเร็จ

## ผลตรวจ HTTP บน production (20 ธ.ค. 2569 ประมาณ 00:52–00:58 น.)

| เส้นทาง | ผลลัพธ์ |
|---|---|
| `/P-BAC/` | 200 `text/html` (4,294 bytes) — อ้าง `/P-BAC/assets/...`, `/P-BAC/manifest.webmanifest`, `/P-BAC/icons/...`, `/P-BAC/favicon.ico` |
| `/P-BAC/manifest.webmanifest` | 200 `application/manifest+json` — `id`/`scope`/`start_url` = `/P-BAC/`; icons = `/P-BAC/icons/icon-192.png`, `/P-BAC/icons/icon-512.png`, `/P-BAC/icons/icon-maskable-512.png`; shortcuts = `/P-BAC/student-login`, `/P-BAC/login`, `/P-BAC/news`, `/P-BAC/downloads` |
| `/P-BAC/sw.js` | 200 `application/javascript` |
| `/P-BAC/favicon.ico`, `/P-BAC/icons/icon-192.png`, `/P-BAC/icons/apple-touch-icon.png` | 200 |
| `/P-BAC/hero1.jpg`, `/P-BAC/hero2.jpg`, `/P-BAC/hero3.jpg`, `/P-BAC/logo.png`, `/P-BAC/version.json` | 200 |
| `/P-BAC/examples/example_photo_1767889070728.png`, `/P-BAC/examples/example_medical_1767889169244.png`, `/P-BAC/news/fb_hd_8.jpg` | 200 |
| `/P-BAC/login`, `/P-BAC/force-change-password`, `/P-BAC/teachers`, `/P-BAC/dashboard/user-roles`, `/P-BAC/student`, `/P-BAC/news`, `/P-BAC/register`, `/P-BAC/check-status`, `/P-BAC/news/calendar` | 301 ไป trailing slash (`.../`) แล้ว 200 `text/html` — SPA โหลดและแสดงผลได้หลัง refresh |
| `/P-BAC/teacher/some-dynamic-id`, `/P-BAC/this-route-does-not-exist` | 404 `text/html` จาก `404.html` fallback — SPA ยังโหลดขึ้น (แสดงหน้า "ไม่พบอาจารย์" / หน้า 404 ของแอป) |

> หมายเหตุ: GitHub Pages เป็น static hosting จึงใช้ `404.html` เป็น fallback สำหรับเส้นทาง dynamic/unknown; เส้นทาง static ทั้งหมดมี `index.html` ของตัวเองและคืน HTTP 200 หลัง redirect ไป trailing slash

## ผลตรวจด้วยเบราว์เซอร์บน production (HTTPS)

- **หน้าแรก:** title `วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)`, typography/layout โหลดครบ, รูปทั้งหมด (logo, hero1–3, YouTube thumbnail, ข่าวจาก Supabase Storage, ข่าวใน `/P-BAC/news/...`) โหลดสำเร็จ (`naturalWidth > 0` ทุกภาพ), ลิงก์ภายในชี้ใต้ `/P-BAC/...`; ไม่มี console error และไม่มี request ที่ล้มเหลว; คำขอ REST/storage ไป Supabase สำเร็จ
- **PWA:** manifest โหลดได้และค่า base path ถูกต้อง; service worker ลงทะเบียนด้วย scope `https://suwannaphum1310.github.io/P-BAC/` และควบคุมหน้าหลัง Reload
- **`/news`:** แสดงหัวข้อ "ข่าวสารและกิจกรรม P-BAC", รูปข่าว 16 รูปโหลดครบ, reload แล้วไม่มี console/network error
- **`/signup` และ `/auth/signup`:** ถูกพาไป `/P-BAC/login`; หน้า `/login` แสดงหัวข้อ "สำหรับอาจารย์และบุคลากร" ไม่มีข้อความหรือลิงก์สมัครสมาชิก/สมัครอาจารย์
- **Deep link + reload:** `/login` → แสดงหน้า login; `/force-change-password` (ไม่ล็อกอิน) → `/login`; `/teachers` → แสดง "ทำเนียบคณะกรรมการและคณาจารย์" (8 หมวดหมู่); `/dashboard/user-roles` (ไม่ล็อกอิน) → `/login`; `/news/calendar` → `/activities-calendar`; reload ทุกหน้าแล้วทำงานปกติ ไม่มี console/network error
- **`/teachers` (สาธารณะ):** ไม่พบชื่อ/อีเมล/รหัสของอาจารย์ทดสอบที่ถูกระงับ (`อ.สมหญิง`, `somying`, `TEST-T001`) — หน้าอยู่ในสถานะ "ยังไม่มีข้อมูลคณะกรรมการ/คณาจารย์"
- **ทดสอบเพิ่มเติม — บัญชีนักศึกษาสาธิต `DBT26001` (ตามเอกสารสาธิต):** ล็อกอินที่ `/student-login` สำเร็จ → `/P-BAC/student`; เปิด `/student/grades`, `/student/schedule`, `/student/attendance`, `/student/documents`, `/profile` ได้ครบ ไม่มี console/network error และไม่มีรูปเสีย; เมื่อพยายามเปิด `/dashboard` และ `/dashboard/user-roles` ระบบแสดง "ไม่สามารถเข้าถึงหน้านี้ได้" (ป้องกันตามสิทธิ์); ล้าง storage ออกจากระบบทดสอบแล้ว
- **หมายเหตุ:** ระหว่างทดสอบที่มีการเปลี่ยนหน้าถี่ ๆ พบหน้า 503 ชั่วคราวจาก GitHub หนึ่งครั้งที่ `/news` และหายไปเมื่อทดสอบซ้ำ (ไม่พบซ้ำในการทดสอบรอบสุดท้าย)

## ผลตรวจ Supabase (anon/publishable key ของโปรเจกต์จริง)

- `GET /auth/v1/settings`: `disable_signup = true`, `mailer_autoconfirm = false`
- `OPTIONS /functions/v1/create-teacher`: HTTP 200 (`ok`)
- `POST /functions/v1/create-teacher` โดยไม่มี user token (หรือใช้ anon key เป็น bearer): HTTP 401 `{"error":"Unauthorized"}`
- `POST /functions/v1/create-user` (action `delete`) โดยไม่มี user token (หรือใช้ anon key เป็น bearer): HTTP 401 `{"error":"Unauthorized"}`
- ฟังก์ชันทั้งสองบนโปรเจกต์ production ทำงานและตอบสนองตามปกติ (ไม่ได้ทดสอบเส้นทางที่ต้องใช้ token ของ Admin/อาจารย์ในรอบนี้)

## ยังไม่ได้ทดสอบบน production ในรอบนี้ (ไม่นับเป็นผ่าน)

- Admin login → `/dashboard/user-roles` → เพิ่มอาจารย์ → เห็นกล่องอีเมล+รหัสชั่วคราว
- Login อาจารย์ครั้งแรก → `/force-change-password` → เปลี่ยนรหัสผ่าน → เข้า `/dashboard`
- Admin ระงับบัญชี → อาจารย์ถูกบังคับออกจากระบบ + ข้อความ "บัญชีนี้ถูกระงับการใช้งาน" → เปิดใช้งานอีกครั้งแล้ว login ได้
- ระบบลบหมวดหมู่คณะกรรมการใน `/dashboard/teachers` (ลบไม่ได้เมื่อมีกรรมการ / หมวดสุดท้าย / fallback หมวดเริ่มต้น)
- `POST /functions/v1/create-teacher` ด้วย teacher token → 403; `POST /functions/v1/create-user` action `delete` ด้วย admin token → 410 (เคยตรวจผ่านบนโปรเจกต์จริงเมื่อ 17 ธ.ค. 2569 ตาม A3 แต่ไม่ได้ทดสอบซ้ำบน production รอบนี้)

## อัปเดตเพิ่มเติม (20 ธ.ค. 2569): Supabase ถูกจำกัดการใช้งาน `exceed_cached_egress_quota` และมาตรการป้องกันในโค้ด

- **สถานะ Supabase ล่าสุด ณ วันเดียวกัน (หลังการตรวจ production ด้านบน):** โปรเจกต์ `adqfgtizpkonkfpkaquk` ถูกจำกัดบริการชั่วคราวและตอบ HTTP **402** กับ `/auth/v1/settings`, `/rest/v1/*`, `/storage/v1/object/public/*` และ `/functions/v1/*` โดยระบุ `Service for this project is restricted due to the following violations: exceed_cached_egress_quota. The project owner must upgrade their plan or remove spend caps to restore service.` — ระหว่างนี้ฟีเจอร์ที่พึ่ง Supabase (ล็อกอิน ข้อมูลข่าว/เอกสารจากฐานข้อมูล การอัปโหลด) จะใช้งานไม่ได้จนกว่ารอบ billing จะรีเซ็ตหรือ Supabase ยกเลิกข้อจำกัด; **ยังไม่ถือว่าปัญหานี้แก้เสร็จบน production และยังไม่ได้ทดสอบ production ซ้ำหลังการเปลี่ยนแปลงด้านล่าง**
- **สาเหตุที่พบในโค้ดเดิม:** รูปสาธารณะถูกอัปโหลดขนาดเต็ม/คุณภาพสูง (สูงสุด 2560px) โดยตั้ง `cacheControl: '3600'` หรือไม่ระบุ, รูปโปรไฟล์ใช้ path เดิมแบบ `upsert` พร้อม `?t=` cache-buster, Service Worker เดิมบังคับทุกคำขอ Supabase เป็น `NetworkOnly` ทำให้รูปสาธารณะถูกดาวน์โหลดใหม่ทุกครั้ง และยังมีสื่อสาธารณะเดิมค้างอยู่ใน Supabase Storage
- **มาตรการที่เพิ่มในโค้ด (ผ่าน `npx tsc --noEmit`, `npm run build` ทั้ง base `/` และ `/P-BAC/`, ตรวจ `dist/sw.js`, ทดสอบฟังก์ชันย่อภาพใน Chromium และทดสอบสคริปต์ด้วย mock server ในเครื่อง):**
  1. `src/utils/mediaUtils.ts`: เพิ่ม `optimizeImageForUpload` + `IMAGE_UPLOAD_PRESETS` (`news` 1600px/0.82/ไม่เกิน 600KB, `hero` 1920px/0.84/ไม่เกิน 800KB, `committeeAvatar`/`profileAvatar` 512px/0.82/ไม่เกิน 150KB) เข้ารหัส WebP พร้อม fallback JPEG และลดคุณภาพ/ขนาดเป็นรอบจนไม่เกินเพดาน; คง GIF/APNG/SVG ต้นฉบับทุกไบต์ (ไม่แตะแอนิเมชัน/เวกเตอร์) และคงวิดีโอเดิม
  2. `AdminNews`, `heroSlideService`, `committeeService`, `AuthContext.uploadAvatar`, `documentService`: ใช้ path ไม่ซ้ำ (`upsert: false`) และ `cacheControl: '31536000'` สำหรับสื่อสาธารณะ; รูปโปรไฟล์เลิกใช้ path เดิม/`?t=`; เอกสารรับสมัคร (PII) ยังอยู่ใน private bucket `application-documents` ตามเดิม และ release JSON (`version.json`) ยังใช้ `cacheControl: '0'` ตามเดิม
  3. `vite.config.ts` (Workbox): เพิ่ม runtime cache แบบ `CacheFirst` สำหรับไฟล์ใน `/media/offloaded/` และสำหรับ **public Supabase Storage** เฉพาะ bucket `applications`/`avatars`: รูป (`supabase-public-images-v1`, 200 รายการ/1 ปี) และเอกสารใน `applications` (`supabase-public-documents-v1`, 30 รายการ/60 วัน) พร้อม `CacheableResponsePlugin`/`ExpirationPlugin` และ `purgeOnQuotaError` โดยวางกฎไว้ก่อนกฎ `NetworkOnly` ของ Supabase; คำขอ auth/REST/functions/private/signed/`application-documents` และวิดีโอยังเป็น `NetworkOnly`; ตรวจ `dist/sw.js` แล้วว่ามีกฎและลำดับถูกต้อง; ไม่ใช้ Supabase Image Transformation (ต้องใช้ Pro plan)
  4. แก้เส้นทาง asset/base path ให้สื่อที่ย้ายมา `/media/offloaded/...` แสดงผลได้ใต้ `/P-BAC/` ในหน้าสาธารณะ หน้าผู้ดูแล และลิงก์ดาวน์โหลด/คัดลอกลิงก์; เพิ่ม `decoding="async"` กับรูปการ์ด/hero ตามจุดที่เหมาะสมโดยไม่กระทบแอนิเมชัน
  5. เพิ่ม `scripts/offload-supabase-media.mjs` สำหรับย้ายสื่อสาธารณะเดิม (`news`, `hero_slides`, `documents`, `profiles`, `teachers`) ไปไว้ใน `public/media/offloaded/`: ค่าเริ่มต้นเป็น audit อ่านอย่างเดียว, `--download` ดาวน์โหลดลงเครื่อง, `--apply --confirm-deployed` จึงแก้ URL ในฐานข้อมูลและต้องมีไฟล์ staged ครบ; ข้ามวิดีโอและไม่แตะข้อมูลผู้สมัคร/PII; ต้องใช้ `SUPABASE_SERVICE_ROLE_KEY` เฉพาะใน shell session และห้าม commit
- **Push/deploy โค้ดชุดนี้แล้ว (20 ธ.ค. 2569):** commit `ab65f9995c6205dd7271c5ebee988da707651e27` ขึ้น `origin/main` โดยไม่ force push; GitHub Actions workflow run `50604256621` (`Deploy web app to GitHub Pages`) สำเร็จ; ตรวจ `https://suwannaphum1310.github.io/P-BAC/sw.js` แล้วพบกฎ `pbac-offloaded-media-v1`, `supabase-public-images-v1`, `supabase-public-documents-v1` อยู่ก่อน `NetworkOnly` ของ Supabase; หน้าแรกและ manifest ตอบ 200 (ยังยืนยันด้วย `curl`/HTTP เท่านั้น ยังไม่ได้ทดสอบ flow ล็อกอิน/อัปโหลดบน production); ตรวจ Supabase ณ 20 ธ.ค. 2569 ~15:54 น. ยังตอบ HTTP **402** `exceed_cached_egress_quota`
- **สิ่งที่ยังต้องทำเมื่อ Supabase กลับมาใช้งานได้:** ทดสอบอัปโหลด/แคช/โหลดซ้ำบน production, รัน `scripts/offload-supabase-media.mjs` ตามลำดับ audit → download → commit/push/deploy → apply (หลังได้รับอนุมัติ), ทดสอบ flow Admin/อาจารย์ C3 และติดตามปริมาณ egress ใน Supabase Dashboard; รายละเอียดอยู่ใน `docs/verification/2026-12-20-supabase-egress-mitigation.md`

## ข้อสังเกต/สิ่งที่ควรทำต่อ

- ควรให้ผู้ดูแลระบบหรือผู้ตรวจรับทดสอบ flow Admin/อาจารย์ข้างต้นบน production ด้วยบัญชีจริง/บัญชีทดสอบที่ได้รับอนุมัติ แล้วบันทึกผลในเช็กลิสต์ C3 ก่อนลงนามตรวจรับ
- ไม่มีการ force push; ประวัติ `origin/main` เดิม (รวม commit README `b01a512`) ยังคงอยู่
- การสแกนไฟล์ที่เพิ่มใน commits ใหม่ (`b01a512..HEAD`) ไม่พบ service_role key, JWT, GitHub token หรือรหัสลับ; `.env` มีเฉพาะ `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`

## อัปเดตเพิ่มเติม (21 ธ.ค. 2569): ข้อมูลบุคลากรตัวอย่าง (DEMO) บนหน้า `/teachers`

- ผลตรวจ `/teachers` ในหัวข้อด้านบน (ยังไม่มีข้อมูลคณะกรรมการ/คณาจารย์) เป็นสถานะ ณ 20 ธ.ค. 2569; ต่อมา commit `9b9d710` เพิ่มข้อมูลตัวอย่าง (DEMO) 8 รายพร้อมป้าย DEMO ชัดเจนบนหน้า `/teachers` และหน้าหลังบ้าน โดยเก็บใน `localStorage` ของเบราว์เซอร์และไม่ใช่ข้อมูลบุคลากรจริง
- ตรวจ production แล้ว (21 ธ.ค. 2569): `/P-BAC/teachers` แสดงแถบ DEMO, หมวด `คณาจารย์ผู้สอน 8`, การ์ด 8 รายพร้อมป้าย DEMO, ค้นหา "สมชาย" เหลือ 1 ราย, ไม่มี console error; GitHub Actions run `50661382025` สำเร็จ
- **ไม่กระทบรายงานฉบับทางการ:** ตาราง 4.2 ข้อ 4 ยังคง "ไม่ผ่าน" (ยังไม่มีข้อมูลบุคลากรจริง) และตาราง 4.3 ยังเว้นว่าง; รายละเอียดใน `docs/verification/2026-12-21-demo-personnel.md`
