# ลดขนาด static แบ่งโค้ดตามเส้นทาง ประกาศปิดปรับปรุงชั่วคราว และแก้สีหน้าเกี่ยวกับวิทยาลัย — P-BAC Portal (21 ธันวาคม 2569)

ต่อจาก [`2026-12-20-supabase-egress-mitigation.md`](./2026-12-20-supabase-egress-mitigation.md) (ระยะที่ 1) และ [`2026-12-21-supabase-egress-phase2.md`](./2026-12-21-supabase-egress-phase2.md) (ระยะที่ 2) เอกสารนี้บันทึกงานรอบที่ 3 ที่ทำได้ทันทีขณะ Supabase ยังถูกจำกัดการใช้งาน: ลดขนาดไฟล์ static ที่เว็บให้บริการเอง, แบ่งโค้ดตามเส้นทาง, เพิ่มประกาศปิดปรับปรุงชั่วคราวเมื่อ Supabase ตอบ HTTP 402 และแก้สีประจำวิทยาลัยในหน้า `/about`

## 1. สถานะปัจจุบัน (21 ธันวาคม 2569)

- **Supabase ยังถูกจำกัด:** ตรวจเมื่อ 21 ธ.ค. 2569 เวลา 14:47 น. และ 23:45 น. (เวลาไทย) ทั้ง `GET /auth/v1/settings` และ `GET /rest/v1/news` ยังตอบ **HTTP 402** ข้อความ `Service for this project is restricted due to the following violations: exceed_cached_egress_quota. The project owner must upgrade their plan or remove spend caps to restore service.` — ยังไม่สามารถล็อกอิน อ่าน/เขียนฐานข้อมูล อัปโหลด หรือรันสคริปต์ offload กับข้อมูลจริงได้จนกว่าจะถึงรอบ billing รีเซ็ต (รอบ 28 พ.ย. – 28 ธ.ค. 2569; อาจมีดีเลย์หลังรีเซ็ต) หรืออัปเกรดเป็น Pro
- **โค้ดขึ้น production แล้ว:** commit `117a50637ae3d10012b9471d07beb5321a74dcd4` (`perf: shrink assets, split routes, and add temporary service notice`) push ขึ้น `origin/main` แบบปกติ (ไม่ force push) และ GitHub Actions workflow `Deploy web app to GitHub Pages` run `50753533639` สำเร็จ; ตามด้วย commit `c0a883fe9efbd370ce285b7b4b1847a7886916c4` (`fix: use correct gold swatch color on About page`) ซึ่งตรวจ production แล้วว่าได้บันเดิลใหม่ (`assets/index-Kh8ZApZN.js`, chunk `About-BPqOQeh8.js`)
- **ยังไม่ถือว่าปัญหา 402 แก้เสร็จ:** ประกาศปิดปรับปรุงเป็นมาตรการชั่วคราวเพื่อแจ้งผู้เยี่ยมชม และจะซ่อนอัตโนมัติเมื่อ Supabase กลับมาปกติ; ยังไม่ได้ทดสอบ flow ที่ต้องใช้ข้อมูล Supabase จริงบน production และยังไม่ได้รัน offload
- **ไม่มีการแก้ไขรายงานทางการหรือเอกสารนำเสนอ:** ค่า SHA-256 ของรายงาน DOCX/PDF บน `E:` และเอกสารนำเสนอ 21 ธ.ค. 2569 ยังตรงกับก่อนหน้านี้ (ดู §6.5); ไม่มีการแก้ข้อมูลบุคลากรจริงหรือข้อมูลสาธิต `/teachers`

## 2. ประกาศปิดปรับปรุงชั่วคราวและสถานะ error หน้า `/news`

### 2.1 `src/components/ServiceStatusBanner.tsx` (ใหม่)

- ตรวจสถานะด้วย `GET ${VITE_SUPABASE_URL}/auth/v1/settings` แนบ `apikey` และ `cache: 'no-store'` (timeout 8 วินาที)
- แสดงแถบประกาศ **เฉพาะเมื่อได้รับ HTTP 402** เท่านั้น: ข้อความ `ระบบข่าวสาร ใบสมัครเรียน และการเข้าสู่ระบบ อยู่ระหว่างปิดปรับปรุงชั่วคราว — ข้อมูลทั่วไปของวิทยาลัยยังใช้งานได้ตามปกติ` (`role="status"`, `aria-live="polite"`, ปุ่มปิด `aria-label="ปิดข้อความแจ้งเตือน"`)
- แคชผลตรวจใน `sessionStorage` คีย์ `pbac_supabase_status_v1` เป็นเวลา 10 นาที (`{ restricted, at }`) เพื่อไม่ให้ยิง `/auth/v1/settings` ซ้ำทุกครั้งที่เปลี่ยนหน้า/รีเฟรชภายในเซสชัน
- การปิดประกาศเก็บใน `sessionStorage` คีย์ `pbac_supabase_notice_dismissed_v1 = "1"` (คงอยู่จนปิดแท็บ/เซสชัน)
- ซ่อนอัตโนมัติบนเส้นทาง `/dashboard*`, `/student` และเส้นทางย่อย, `/profile*`, `/force-change-password*` (นิพจน์ regex `^\/(?:dashboard|student(?:\/|$)|profile(?:\/|$)|force-change-password(?:\/|$))`)
- **ไม่แสดงประกาศหลอกเมื่อเน็ตหลุด/ออฟไลน์:** กรณี `fetch` error/timeout จะไม่ตั้ง `restricted = true` และไม่เขียนแคช; กรณีตอบ HTTP อื่นที่ไม่ใช่ 402 (รวม 200/401/404) จะบันทึก `restricted: false` และไม่แสดงประกาศ — เมื่อ Supabase กลับมาปกติ ประกาศจะหายไปเองหลังแคชหมดอายุหรือเปิดเซสชันใหม่

### 2.2 `src/pages/NewsPage.tsx`

- เก็บ error จาก Supabase แล้ว throw เพื่อแยกสถานะ "โหลดข่าวไม่สำเร็จ" ออกจาก "ไม่พบข่าวสารที่ค้นหา"
- แสดงหัวข้อ `ไม่สามารถโหลดข่าวสารได้ในขณะนี้`, คำอธิบาย `ระบบข่าวสารอยู่ระหว่างปิดปรับปรุงชั่วคราว กรุณาลองใหม่อีกครั้งภายหลัง` และปุ่ม `ลองโหลดอีกครั้ง` (รีเซ็ตสถานะ error และเพิ่ม `reloadKey` เพื่อเรียกข้อมูลใหม่)
- คงการแบ่งหน้าข่าว 9 รายการ/หน้าและ lazy media จากระยะที่ 2 ไว้ทั้งหมด

## 3. การลดขนาดไฟล์ static (ทำในที่เดิม/อัปเดต path ที่อ้างอิง)

ประมวลผลด้วย Pillow: JPEG บีบอัดใหม่แบบ progressive (quality ~78–80, ย่อขนาดภาพข่าวสูงสุด 1200 px เฉพาะเมื่อไฟล์เล็กลง), PNG ลดสี/quantize เมื่อเล็กลง, โลโก้ย่อเป็น 384×384, `favicon.ico` สร้างใหม่หลายขนาด (16/32/48), รูปตัวอย่างใบสมัคร 6 รูปเปลี่ยนจาก PNG เป็น WebP 800×800 quality 82 และอัปเดต path ใน `src/pages/Register.tsx` เป็น `.webp` ทั้ง 6 จุด (ลบไฟล์ `.png` เดิมออก)

### 3.1 สรุปรายกลุ่ม (เฉพาะไฟล์ที่เปลี่ยนแปลง)

| กลุ่มไฟล์ | ไฟล์ | ก่อน (bytes) | หลัง (bytes) | ลดลง |
|---|---:|---:|---:|---:|
| `src/assets/` (`about-college.jpg`, `logo.png`) | 2 | 4,021,620 | 476,407 | 88.2% |
| `public/examples/` (PNG 6 → WebP 6) | 6 เดิม → 6 ใหม่ | 2,785,011 | 149,612 | 94.6% |
| `public/logo.png`, `public/favicon.ico` | 2 | 2,069,506 | 188,692 | 90.9% |
| `public/hero1.jpg`, `hero2.jpg`, `hero3.jpg` | 3 | 1,331,767 | 627,502 | 52.9% |
| `public/icons/` (`icon-512`, `icon-maskable-512`, `icon-192`, `apple-touch-icon`) | 4 | 546,546 | 260,268 | 52.4% |
| `public/news/` (เฉพาะไฟล์ที่แก้ไข; ทั้งโฟลเดอร์ 44 ไฟล์เหลือ 1,860,997 bytes) | 33 | 4,043,311 | 1,546,447 | 61.8% |
| **รวมไฟล์ที่เปลี่ยนแปลง** | **แก้ไข 44 + ลบ 6 + เพิ่ม 6** | **14,797,761** | **3,248,928** | **78.0%** |

- `public/` ทั้งโฟลเดอร์ (63 ไฟล์): **11,127,264 → 3,123,644 bytes** (ลด 8,003,620 bytes / 71.9%)
- ตัวอย่างไฟล์ที่ลดมาก: `src/assets/about-college.jpg` 2,986,867 → 297,666; `public/favicon.ico` 1,034,753 → 9,951; `public/logo.png` และ `src/assets/logo.png` 1,034,753 → 178,741 ต่อไฟล์; `public/hero2.jpg` 719,967 → 252,108; `public/news/fb_hd_8.jpg` 714,141 → 179,878; `public/news/pbac_admission_1920.jpg` 719,967 → 172,120; `public/icons/icon-512.png` 288,139 → 122,519; `public/examples/example_photo_1767889070728.png` 434,628 → `example_photo_1767889070728.webp` 19,106
- ตรวจว่าไม่มีโค้ดส่วนอื่นอ้างอิง `/examples/*.png` เดิม (grep พบเฉพาะ `Register.tsx` ซึ่งอัปเดตเป็น `.webp` แล้ว); URL เก่าของ `.png` จะตอบ 404 ตามที่ตั้งใจ
- ไม่เปลี่ยนชื่อไฟล์ static อื่นและไม่แก้เนื้อหาข่าว/ภาพเชิงเนื้อหา; ภาพ AI/สื่อเดิมในรายงานทางการไม่ถูกแตะ

## 4. แบ่งโค้ดตามเส้นทางและปรับ PWA precache

### 4.1 `src/App.tsx` + `src/components/RouteLoading.tsx` (ใหม่)

- เปลี่ยนการ import หน้าเว็บทุกหน้า (ยกเว้น `Index` หน้าแรก) เป็น `React.lazy(() => import(...))` ครอบ `<Routes>` ด้วย `<Suspense fallback={<RouteLoading />}>`
- `ServiceStatusBanner` ถูกเรนเดอร์นอก `Suspense` จึงแสดงได้ทันทีไม่ว่าหน้าใดจะกำลังโหลด chunk
- `RouteLoading` เป็น spinner เข้าถึงได้ (`role="status"`, `aria-label="กำลังโหลด..."`, สี `bg-background`/`text-foreground` รองรับ light/dark)

### 4.2 `vite.config.ts` (Workbox/PWA)

- ลบ `includeAssets` ที่ทำให้เกิดรายการ precache ซ้ำซ้อน
- เพิ่ม `webp` ใน `globPatterns`
- เพิ่ม `globIgnores: ["media/offloaded/**", "news/**", "hero2.jpg", "hero3.jpg"]` — ภาพข่าว seed เดิมใน `public/news/**` (~1.86 MB) และสไลด์ `hero2.jpg`/`hero3.jpg` จะโหลดเมื่อแสดงผลจริงและใช้ HTTP cache ของเบราว์เซอร์ ไม่ถูก precache ไว้ใช้ออฟไลน์; `hero1.jpg` และรูปตัวอย่าง `.webp` ทั้ง 6 ยังอยู่ใน precache
- คง runtime caching เดิม: `media/offloaded/**` CacheFirst, รูป/public docs ของ Supabase CacheFirst, Supabase อื่น ๆ NetworkOnly, Google Fonts/cdnjs StaleWhileRevalidate

### 4.3 ผล build (production build base `/P-BAC/`)

| รายการ | ก่อนรอบนี้ | หลังรอบนี้ |
|---|---:|---:|
| ขนาด `dist/` ทั้งหมด | 19,664,332 bytes | 8,137,629 bytes (ลด ~58.6%) |
| Main entry JS | `assets/index-DypY7BsF.js` ~3.58 MB | `assets/index-Kh8ZApZN.js` (975,823 bytes; gzip 263,851) |
| CSS หลัก | `assets/index-DB06XDrQ.css` | 234,617 bytes (gzip 34,482) |
| JS หน้าแรก (entry + Supabase client) | ~3.58 MB | ~1.13 MB raw (`index-*.js` 975,823 + `index.es-*.js` 150,775) |
| Chunk ที่แยก lazy (ใหญ่สุด) | — | `useExcelExport-*.js` 886,042; `AdminDashboard-*.js` 493,994; `index.es-*.js` 150,775 |
| PWA precache | 79 entries (~19 MB) | 118 entries (5,570.20 KiB) |

- ตรวจ `dist/sw.js`: 118 รายการ, ไม่มี `news/`, `hero2.jpg`, `hero3.jpg`; มี `hero1.jpg` และ `examples/*.webp` 6 รายการ; ไม่มี URL ซ้ำ
- Vite ยังมีคำเตือน chunk ใหญ่เกิน 500 kB (`index-*.js`, `useExcelExport-*`, `AdminDashboard-*`) แต่ build ผ่าน; chunk เหล่านี้เป็น lazy ยกเว้น entry หลัก

## 5. แก้สีประจำวิทยาลัยในหน้า `/about`

- ปัญหา: การ์ด "สีประจำวิทยาลัย (Official Colors)" แสดง swatch ของ `สีทอง (Gold)` เป็นสีแดงเลือดหมู (`bg-[#8b0000]`) เหมือนกับ `สีแดงเลือดหมู (Crimson)`
- แก้ `src/pages/About.tsx`: เปลี่ยน swatch สีทองเป็น `bg-gold-500` (brand gold token ใน `tailwind.config.ts`: `#F0A038` — "สีทองจากตราสัญลักษณ์วิทยาลัย (ดอกบัวทอง)")
- ตรวจ local preview หน้า `/about` (dark theme): swatch Crimson คำนวณได้ `rgb(139, 0, 0)` และ swatch Gold คำนวณได้ `rgb(240, 160, 56)`; ภาพหน้าจอยืนยันว่าเป็นสีทองจริง
- ตรวจ production: entry `assets/index-Kh8ZApZN.js` ตรงกับ build ล่าสุด; `About-BPqOQeh8.js` มี `bg-gold-500`; CSS มีกฎ `.bg-gold-500{...background-color:rgb(240 160 56 / ...)}`; deep link `/about` โหลด entry เดียวกัน

## 6. ผลทดสอบ (21 ธันวาคม 2569)

### 6.1 Typecheck / build / diff

- `npx tsc --noEmit`: ผ่าน (ก่อนและหลังแก้สี)
- `VITE_BASE_PATH='/P-BAC/' npm run build`: ผ่าน (precache 118 entries 5,570.20 KiB; หลังแก้สี entry `index-Kh8ZApZN.js`)
- `git diff --check`: ผ่าน (มีเพียงคำเตือน LF/CRLF ของ Git ตามปกติ)

### 6.2 ทดสอบกับ Supabase จริงที่ตอบ 402 (local preview build production base `/P-BAC/`)

- ล้าง Service Worker/cache เก่าที่ค้างในเบราว์เซอร์ทดสอบก่อนโหลด build ใหม่ (ดูข้อควรระวัง §7)
- หน้าแรก: ตรวจ `/auth/v1/settings` ได้ 402 → แถบประกาศแสดงข้อความครบ, เขียน `pbac_supabase_status_v1` = `{"restricted":true,"at":...}`; รีเฟรชภายในเซสชันไม่ยิง `/auth/v1/settings` ซ้ำ; กดปุ่มปิดแล้ว `pbac_supabase_notice_dismissed_v1=1` และยังซ่อนหลังรีเฟรช
- `/news`: แสดง `ไม่สามารถโหลดข่าวสารได้ในขณะนี้` + คำอธิบาย + ปุ่ม `ลองโหลดอีกครั้ง` (ไม่ใช่ `ไม่พบข่าวสารที่ค้นหา`), ไม่มี spinner ค้าง, โหลด lazy chunk `NewsPage-*.js` สำเร็จ, console มีเฉพาะ error ที่คาดไว้จากการตอบ 402 ของ Supabase
- lazy routes: `/about` โหลด chunk แยกและรูป `assets/about-college-DREP5LGZ.jpg` (natural 1600×1195); `/register` โหลด chunk แยกและรูปตัวอย่าง `.webp` (`GET` ตรงได้ 200, `image/webp`, 19,106 bytes); `/teachers` ยังแสดงป้าย DEMO และข้อมูลสาธิตตามเดิม
- ทดสอบ mock admin session กับ `/dashboard/news`: หน้าแอดมินโหลดผ่าน lazy chunk และไม่แสดงแถบประกาศ

### 6.3 ทดสอบกับ mock Supabase ที่ตอบ 200 (healthy)

- สร้าง build แยก `dist-egress-test/` ชี้ไปที่ mock `http://127.0.0.1:4199` (key `test-anon-key`, project `test`) แล้วลบ build/test server หลังทดสอบ
- mock `GET /auth/v1/settings` ตอบ 200 (`disable_signup: true`, `mailer_autoconfirm: false`) → แอปบันทึก `pbac_supabase_status_v1` = `{"restricted":false,...}` และ **ไม่แสดงแถบประกาศ**
- หน้าแรกโหลดปกติ; `/news` โหลดข่าว mock และแสดง `แสดง 1–9 จาก 26 ข่าว` พร้อมปุ่มหน้า 1/2/3; `/dashboard/news` (mock admin session) โหลดหน้า `จัดการข่าวประกาศ` ได้และไม่มีแถบประกาศ

### 6.4 Production (`https://suwannaphum1310.github.io/P-BAC/`)

- หลัง deploy commit `117a506`: HTTP 200 หน้าแรก, `/news`, `/register`, `/about`; entry `assets/index-BW0k-KM2.js` ตรงกับ build ในเครื่อง; ตรวจไฟล์ JS พบข้อความประกาศปิดปรับปรุง/ปุ่มปิด และ lazy chunk `NewsPage-C3StD4Af.js` มีข้อความ error state + ปุ่มลองใหม่ครบ; `Register-R9UOddEd.js` อ้างอิง `.webp` 6 ไฟล์และไม่มี `.png` เดิม
- ตรวจ HTTP ไฟล์ static บน production: `logo.png` 200 (178,741 bytes), `icons/icon-512.png` 200 (122,519), `favicon.ico` 200 (~9.95 KB), `examples/example_photo_1767889070728.webp` 200 `image/webp` 19,106 bytes (800×800), `examples/example_photo_1767889070728.png` 404, `news/pbac_admission_1920.jpg` 200 (172,120 bytes), `news/fb_hd_8.jpg` 200 (179,878), `hero2.jpg` 200 (252,108)
- ตรวจ `sw.js` production: 118 entries; ไม่มี `news/`, `hero2.jpg`, `hero3.jpg`; มี `hero1.jpg` และ `.webp` ตัวอย่าง 6 รายการ
- ทดสอบเบราว์เซอร์ production (หลังล้าง SW/cache เก่าในแท็บทดสอบ): หน้าแรกแสดงแถบประกาศจริงจาก 402; `/news` แสดง error state + ปุ่มลองใหม่ + แถบประกาศ; `/register` เปิดป๊อปอัปตัวอย่างแล้วรูป WebP แสดง 800×800; `/about` รูปวิทยาลัยแสดงผล; `/teachers` ป้าย DEMO ยังอยู่
- หลัง deploy commit `c0a883f`: production entry `assets/index-Kh8ZApZN.js` ตรงกับ build ล่าสุด, `About-BPqOQeh8.js` มี `bg-gold-500`, `/about` โหลด entry เดียวกัน
- ตรวจ Supabase ซ้ำ 21 ธ.ค. 2569 (14:47 น. และ 23:45 น.): `/auth/v1/settings` และ `/rest/v1/news` ยังตอบ 402 `exceed_cached_egress_quota` — ยังไม่ทดสอบ dynamic flow จริงบน production

### 6.5 ไฟล์รายงานทางการและเอกสารนำเสนอไม่ถูกแก้

ตรวจ SHA-256 เมื่อ 21 ธ.ค. 2569 ตรงกับค่าเดิมทุกไฟล์:
- รายงาน DOCX: 7,573,816 bytes `56f43833ac5b4eb4a4c031780ed7d1fa1da267f63d71bd955254394fc230c7ee`
- รายงาน PDF: 1,175,623 bytes `612a0e175b9d5c273815b11ab9d88965ecae5a82f1499e7abdf79311ee2a4b8c`
- เอกสารนำเสนอ PDF: 516,897 bytes `91f0d0157f54c5a803b58084d39a8e06505ddf881feb3909f2d171103159836e`
- เอกสารนำเสนอ DOCX: 57,249 bytes `96a5ff491b3a5b6f5d4316bcd9d08069401eff5c16e9cba276a8c322eb2e0cc6`
- เอกสารนำเสนอ MD: 51,858 bytes `782f2ace2b9fee0501d98c4d6dd5a7099e243acea65b880b88f0e06b96315bac`

## 7. ข้อจำกัดและข้อควรระวัง

- **ยังไม่หาย 402:** static asset และหน้าเว็บทั่วไปเสิร์ฟจาก GitHub Pages ได้ แต่ฟีเจอร์ที่พึ่ง Supabase (ข่าวจริง ใบสมัคร ล็อกอิน ฐานข้อมูล Storage Edge Functions) ยังใช้งานไม่ได้จนกว่าโควตาจะรีเซ็ต/อัปเกรด; ประกาศเป็นเพียงการสื่อสารชั่วคราว
- **ผลต่อ offline/PWA:** ภาพข่าว seed เดิมใน `public/news/**` และ `hero2.jpg`/`hero3.jpg` ไม่อยู่ใน precache จึงไม่พร้อมใช้ออฟไลน์ทันทีหลังติดตั้ง PWA (จะโหลดจากเครือข่ายเมื่อแสดงและอาศัย HTTP cache ของเบราว์เซอร์) — แลกกับการลดขนาด precache จาก ~19 MB เหลือ ~5.57 MB และลด egress/เวลาติดตั้งบนมือถือ; `hero1.jpg` และรูปตัวอย่าง `.webp` ยัง precache ตามเดิม
- **Service Worker เดิม:** ผู้ที่เคยเปิดเว็บก่อน deploy อาจยังเห็นบันเดิลเก่าจาก SW cache ในการเปิดครั้งแรก จนกว่า SW ใหม่จะติดตั้ง/activate และโหลดซ้ำ (config ใช้ `registerType: "autoUpdate"`, `skipWaiting: true`, `clientsClaim: true`); ในการทดสอบต้องล้าง SW/cache เก่าของแท็บทดสอบก่อนตรวจบันเดิลใหม่
- **Chunk ใหญ่:** ยังมีคำเตือน chunk >500 kB (entry หลัก ~976 kB, `useExcelExport` ~886 kB, `AdminDashboard` ~494 kB) — ไม่กระทบการ build แต่เป็นโอกาสลดต่อในอนาคต (เช่น dynamic import ไลบรารี Excel เพิ่มเติม)
- **URL รูปตัวอย่างเดิม:** `.png` ทั้ง 6 ถูกแทนด้วย `.webp` และลบออกแล้ว; ลิงก์ภายในอัปเดตครบ แต่ external bookmark/ลิงก์ภายนอกที่ชี้ `.png` เดิมจะ 404
- **การวัด egress จริง:** ยังประเมินไม่ได้ขณะ 402; ตัวเลข static/precache เป็นการวัดจากไฟล์/build จริงในเครื่องและ production ไม่ใช่ตัวเลข usage จาก Supabase

## 8. แผนดำเนินการหลัง Supabase รีเซ็ต 28 ธ.ค. 2569 และการติดตาม egress

> รายละเอียดวิธีรันสคริปต์และหลักการอยู่ใน [`2026-12-20-supabase-egress-mitigation.md`](./2026-12-20-supabase-egress-mitigation.md) §5 และ [`2026-12-21-supabase-egress-phase2.md`](./2026-12-21-supabase-egress-phase2.md) §5; ห้ามใส่ `SUPABASE_SERVICE_ROLE_KEY` ในไฟล์ `.env` ของ Vite หรือ commit ลง Git — ตั้งใน shell session ชั่วคราวเท่านั้น

### 8.1 ตรวจสภาพหลังรีเซ็ต (28 ธ.ค. 2569 หรือหลังอัปเกรด Pro)

1. ตรวจ `GET https://adqfgtizpkonkfpkaquk.supabase.co/auth/v1/settings` และ `GET /rest/v1/news?select=id&limit=1` ด้วย anon key ว่าตอบ 200 (ไม่ใช่ 402) — หากยัง 402 ให้รอรีเฟรช/ดีเลย์หลังรอบรีเซ็ต (เผื่อถึง ~48 ชม.) และตรวจ Supabase Dashboard → Usage → Bandwidth/Storage; หากต้องการใช้งานทันทีต้องอัปเกรด Pro/ยกเลิก spend cap
2. ทดสอบ dynamic flow บน production ด้วยข้อมูลจริง: `/news` โหลดข่าวจริง/แบ่งหน้า/เปิดรายละเอียด, หน้าแรกโหลดสไลด์จริง, `/login` และพอร์ทัลนักศึกษา/แอดมิน, อัปโหลดรูปข่าว/hero ใหม่แล้วตรวจ `Cache-Control` 1 ปีและขนาดไฟล์, ตรวจว่าแถบประกาศ 402 หายไปเองหลัง Supabase กลับมาปกติ
3. ตรวจรายงาน Usage ของ Supabase ก่อน offload เพื่อบันทึก baseline และดูว่ามีวัตถุใดถูกเรียกมากที่สุด (โดยเฉพาะไฟล์วิดีโอเดิม)

### 8.2 ขั้นตอน offload สื่อสาธารณะ (`scripts/offload-supabase-media.mjs`)

รันตามลำดับ (safe by default; audit/download ไม่แก้ฐานข้อมูล):

```powershell
# 1) Audit (read-only) — ดูรายการไฟล์/ขนาด/ตารางที่ยังอ้าง Supabase Storage
$env:SUPABASE_SERVICE_ROLE_KEY = "<service-role-key-จาก shell session เท่านั้น>"
node scripts/offload-supabase-media.mjs

# 2) ดาวน์โหลดไฟล์สาธารณะลง public/media/offloaded/ + เขียน SQL ให้ตรวจ (ไม่แก้ DB)
node scripts/offload-supabase-media.mjs --download --sql .\offload-review.sql
```

4. ตรวจไฟล์ที่ดาวน์โหลด (ขนาด/ภาพ/ไม่มี PII; สคริปต์อ่านเฉพาะตารางสาธารณะ `news`, `hero_slides`, `documents`, `profiles`, `teachers` ไม่แตะ `applications`/`application-documents`) แล้ว commit + push ไฟล์ใน `public/media/offloaded/` ขึ้น `origin/main`
5. รอ GitHub Actions deploy สำเร็จ แล้วตรวจ `https://suwannaphum1310.github.io/P-BAC/media/offloaded/...` ว่าตอบ 200 และโหลดผ่าน Service Worker runtime cache `pbac-offloaded-media-v1` ได้
6. **หลังยืนยันว่าไฟล์ขึ้น production แล้วเท่านั้น** จึงอัปเดตฐานข้อมูลให้ชี้ path ใหม่ (ต้องมี `--confirm-deployed`):

```powershell
node scripts/offload-supabase-media.mjs --apply --confirm-deployed
```

7. ตรวจหน้าเว็บ production ว่าข่าว/สไลด์/เอกสาร/รูปอาจารย์ยังแสดงครบ; เก็บ `offload-review.sql` ไว้อ้างอิง (สคริปต์ไม่อัปเดต/ลบไฟล์ใน Storage ให้อัตโนมัติ — ตรวจและจัดการ Storage แยกตามนโยบาย)
8. **ย้ายวิดีโอเดิมขึ้น YouTube:** หลีกเลี่ยงการอัปโหลดไฟล์วิดีโอใหม่เข้า Supabase Storage โดยเด็ดขาด (โค้ดแอดมินปฏิเสธแล้ว); วิดีโอเดิมที่มีอยู่ให้อัปขึ้น YouTube แล้วเปลี่ยนการอ้างอิงเป็นลิงก์ YouTube หลังตรวจการเล่นจริง; รูปหลายภาพยังใช้ Facebook embed ได้ตามเดิม

### 8.3 การติดตามและเกณฑ์ตัดสินใจ

- เป้าหมายหลังรีเซ็ต: cached egress **≤ 3.5 GB/เดือน (~119 MB/วัน)** จากโควตา Free 5 GB/เดือน; ตรวจ Usage → Bandwidth/Storage ทุกวันอย่างน้อย 7 วันแรกหลังเปิดใช้งาน และบันทึกในตารางนี้:

| วันที่ | Cached egress สะสม (GB) | เพิ่มต่อวัน (MB) | Storage (GB) | หมายเหตุ/การดำเนินการ |
|---|---:|---:|---:|---|
| 28/12/2569 | | | | เริ่มติดตามหลังรีเซ็ต/หลัง offload |

- หากแนวโน้มเกิน ~120 MB/วัน หรือมีผู้เยี่ยมชมจริงเพิ่มขึ้นมาก: จำกัด/ตรวจไฟล์ที่มีขนาดใหญ่ที่สุดและพิจารณา **Supabase Pro (~$25/เดือน, cached egress 250 GB)** หรือย้ายสื่อสาธารณะไป R2/CDN/GitHub Pages; ข้อมูลเดิมชี้ว่า 1,000 ผู้เยี่ยมชมใหม่/เดือนเริ่มเสี่ยงบนเว็บเดิม และ 1,000 คน/วันไม่ยั่งยืนบน Free Plan
- หากไม่ได้อัปเกรด Pro และไม่ลดอัตราการใช้: คาดการณ์จากอัตราเดิม (~5 GB หมดภายใน ~5–6 ม.ค. 2570) ว่าโควตาจะหมดซ้ำอีกประมาณต้นเดือนมกราคม ดังนั้นต้องติดตามและ offload ภายในสัปดาห์แรกหลังรีเซ็ต

## 9. ไฟล์อ้างอิง

- `src/components/ServiceStatusBanner.tsx`, `src/components/RouteLoading.tsx`
- `src/App.tsx`, `src/pages/NewsPage.tsx`, `src/pages/Register.tsx`, `src/pages/About.tsx`, `vite.config.ts`
- `docs/verification/2026-12-20-supabase-egress-mitigation.md`
- `docs/verification/2026-12-21-supabase-egress-phase2.md`
- `docs/verification/REMAINING-TASKS-CHECKLIST-20261217.md`
- `scripts/offload-supabase-media.mjs`
