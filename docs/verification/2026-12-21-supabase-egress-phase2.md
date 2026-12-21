# มาตรการลด Supabase egress ระยะที่ 2 — P-BAC Portal (21 ธันวาคม 2569)

ต่อจาก [`2026-12-20-supabase-egress-mitigation.md`](./2026-12-20-supabase-egress-mitigation.md) (ระยะที่ 1: บีบอัดรูปก่อนอัปโหลด, `cacheControl` 1 ปี, Service Worker `CacheFirst` และสคริปต์ offload) เอกสารนี้บันทึกการลด egress เพิ่มเติมที่ทำได้ทันทีขณะ Supabase ยังถูกจำกัด

## 1. สถานะปัจจุบัน

- Supabase โปรเจกต์ `adqfgtizpkonkfpkaquk` (Free plan) **ยังตอบ HTTP 402 `exceed_cached_egress_quota`** ไม่สามารถล็อกอิน อัปโหลด อ่าน Storage/ฐานข้อมูล หรือรันสคริปต์ offload กับข้อมูลจริงได้จนกว่าจะถึงรอบ billing รีเซ็ต (รอบ 28 พ.ย. – 28 ธ.ค. 2569; อาจมีดีเลย์หลังรีเซ็ต) หรืออัปเกรดเป็น Pro
- การเปลี่ยนแปลงรอบนี้เป็น **การลดปริมาณดาวน์โหลดจาก Supabase Storage ฝั่งเว็บไซต์** ซึ่งมีผลทันทีเมื่อ deploy ขึ้น GitHub Pages (โค้ดเว็บไม่ได้ถูกจำกัด)
- **ยังไม่ถือว่าปัญหา 402 บน production แก้เสร็จ** และยังไม่ได้ทดสอบกับข้อมูล Supabase จริงหลังแก้รอบนี้ การทดสอบด้านล่างใช้ mock Supabase Server ในเครื่องเพื่อวัดจำนวน request/ไบต์จริงของเว็บที่ build แล้ว
- ไม่มีการแก้ไขรายงานทางการ (เล่มรายงาน/DOCX/PDF) หรือข้อมูลบุคลากรจริงในรอบนี้

## 2. สิ่งที่ลด egress เพิ่มเติมในโค้ด

| ไฟล์ | การเปลี่ยนแปลง | ผลต่อ egress |
|---|---|---|
| `src/pages/NewsPage.tsx` | แบ่งหน้า `/news` ฝั่ง-client หน้าละ 9 การ์ด (แสดง `X–Y จาก N`, ปุ่มเลขหน้า/…); รีเซ็ตหน้าเมื่อค้นหาหรือเปลี่ยนหมวด; เลือกเฉพาะคอลัมน์ที่ใช้ (`id, title, content, image_url, facebook_embed, source, category, facebook_post_url, created_at`) | เดิมเปิด `/news` โหลดการ์ดข่าวทั้งหมดพร้อมรูป/วิดีโอ/แกลเลอรีทุกชิ้น; ตอนนี้หน้าแรกโหลดเฉพาะรูปปก 9 รูป (และข่าวปกวิดีโอเป็น placeholder) |
| `src/components/MediaDisplay.tsx` | โหมดการ์ดแสดงเฉพาะรูปปก + ป้าย `+N รูป`, รูปปก `loading="lazy"`; วิดีโอตรงในการ์ดเป็น placeholder กดเล่นภายหลัง (ไม่มี `<video>` ในลิสต์); รายละเอียด/lightbox โหลดเฉพาะภาพปัจจุบัน (ภาพอื่นเป็นปุ่มตัวเลข), วิดีโอ `preload="none"` ไม่ autoplay; ambient glow ไม่ดึง Storage ซ้ำ; ลบโค้ด autoplay/volume ที่ไม่ใช้แล้ว | ไม่ดาวน์โหลดภาพแกลเลอรีหรือไฟล์วิดีโอจนกว่าผู้ใช้จะเปิดดู/กดเล่นจริง และไม่โหลดรูปซ้ำเพื่อทำพื้นหลังเบลอ |
| `src/components/HeroCarousel.tsx` | เรนเดอร์เฉพาะสื่อของสไลด์ที่กำลังแสดง (ทั้ง desktop และ mobile; สไลด์อื่นเป็น gradient placeholder), หยุดเลื่อนอัตโนมัติเมื่อ hero อยู่นอกจอ (`IntersectionObserver`) หรือแท็บอยู่เบื้องหลัง (`visibilitychange`), วิดีโอตรงใน hero เป็น click-to-play (`preload="none"`, มี controls) และหยุดเลื่อนอัตโนมัติระหว่างสไลด์วิดีโอ; ภาพสไลด์ที่แสดงเป็น eager | เปิดหน้าแรกแล้วดาวน์โหลดเฉพาะสื่อของสไลด์แรก ไม่ดาวน์โหลดสไลด์ถัดไป/วิดีโอที่ซ่อนอยู่ |
| `src/pages/Index.tsx` | จำกัดคอลัมน์ข่าว homepage; iframe แผนที่ `loading="lazy"`; รูป sidebar/รูปคณะผู้บริหาร `loading="lazy" decoding="async"`; การ์ดวิดีโอ sidebar เป็น placeholder ไม่ดึง metadata/ไบต์วิดีโอ | ลดทั้ง JSON ของข่าว, รูปที่อยู่นอกจอ และไม่แตะไฟล์วิดีโอในลิสต์ |
| `src/pages/FindTeachers.tsx` | รูป avatar คณะกรรมการเป็น `loading="lazy" decoding="async"` | รูปที่อยู่นอกจอไม่ถูกดาวน์โหลดทันที |
| `src/pages/student/StudentDashboard.tsx` | จำกัดคอลัมน์ข่าวล่าสุด (`id, title, content, image_url, category, created_at`) | ลด JSON ของ REST ที่ส่งให้ทุกครั้งที่เปิดแดชบอร์ดนักศึกษา |
| `src/services/calendarService.ts` | จำกัดคอลัมน์ข่าวปฏิทินการศึกษา (`id, title, content, is_published, created_at, updated_at`) | ลด JSON เมื่อเปิดปฏิทิน |
| `src/pages/admin/AdminNews.tsx` | ปฏิเสธการอัปโหลดไฟล์วิดีโอและ URL ไฟล์วิดีโอโดยตรง พร้อมข้อความแนะนำให้ใช้ลิงก์ YouTube; `accept` เหลือเฉพาะรูปภาพ; บันทึก `facebook_embed` ใน payload ข่าว (ยังคง logic retry กรณี schema ยังไม่มีคอลัมน์); รูป preview ในคลังสื่อใช้ lazy ยกเว้นรูปที่เลือก | ป้องกันการสร้างไฟล์วิดีโอใหม่ใน Supabase Storage (แหล่งเปลือง egress หลัก) และคงการฝังโพสต์ Facebook หลายภาพไว้ได้ |
| `src/pages/admin/AdminHeroSlides.tsx` | ปฏิเสธการอัปโหลดวิดีโอ (ทั้งในฟอร์มสไลด์และคลังสื่อ) และ URL ไฟล์วิดีโอโดยตรง; `accept` เฉพาะรูปภาพ; thumbnail วิดีโอเดิมแสดงเป็นไอคอน `Film` แทน `<video preload="metadata">`; อัปเดตข้อความแนะนำ YouTube | ไม่ดาวน์โหลด metadata/ไบต์วิดีโอในหน้าแอดมิน และไม่เพิ่มไฟล์วิดีโอใหม่อีก |
| `src/services/heroSlideService.ts` | `uploadMedia` ตรวจและปฏิเสธไฟล์วิดีโอ/ไฟล์ที่ไม่ใช่รูปภาพก่อนอัปโหลด (รองรับเฉพาะรูปภาพรวม GIF/SVG/APNG) และใช้ `PUBLIC_MEDIA_CACHE_CONTROL` | บังคับกฎระดับ service ไม่ให้มีการอัปโหลดวิดีโอเล็ดลอดได้ |
| `src/utils/mediaUtils.ts` | ปรับ `IMAGE_UPLOAD_PRESETS`: `news` 1440px / quality 0.80 / เพดาน 450 KB (เดิม 1600 / 0.82 / 600 KB), `hero` 1920px / 0.80 / 600 KB และ min 1280px (เดิม 0.84 / 800 KB / 1024px) | ไฟล์รูปใหม่เล็กลงทั้งตอนดาวน์โหลดครั้งแรกและตอน cache ใหม่ |

**สิ่งที่ยังคงเดิม:** วิดีโอเดิมที่เก็บใน Supabase ยังแสดง/แก้ไขได้ (เปลี่ยนเป็น click-to-play เท่านั้น), ลิงก์ YouTube และ Facebook embed ยังทำงาน, การ์ดข่าวเลื่อนแนวนอนบนมือถือ, blur ของ header, welcome modal, รูป AI เดิม, ข้อมูลข่าวเดิม และรูปแบบรายงานทางการทั้งหมด

## 3. ผลทดสอบในเครื่อง (21 ธันวาคม 2569)

### 3.1 Build และ typecheck

- `npx tsc --noEmit`: ผ่าน
- `VITE_BASE_PATH='/P-BAC/' npm run build`: ผ่าน (PWA precache 79 entries)
- `git diff --check`: ผ่าน (ไม่มี whitespace error; มีเพียงคำเตือน LF/CRLF ของ Git ตามปกติ)

### 3.2 ทดสอบเว็บที่ build แล้วกับ mock Supabase (นับ request/ไบต์จริง)

สร้างชุดทดสอบแยก (`dist-egress-test/`, ลบออกหลังทดสอบ) ชี้ไปที่ mock server ในเครื่อง (`127.0.0.1:4199`) พร้อม URL สื่อแบบ token ไม่ซ้ำเพื่อไม่ให้ติด HTTP cache/SW cache จากรอบก่อน และให้ REST ตอบ `Cache-Control: no-store` เพื่อวัดการโหลดสด:

- **หน้าแรก (`/`) เปิดใหม่:**
  - REST: `GET /rest/v1/hero_slides` 1 ครั้ง, `GET /rest/v1/news` 1 ครั้ง
  - Storage ตอนโหลดครั้งแรก: **เฉพาะ `hero1.png` (สไลด์ที่แสดง) 1 ครั้ง**; ไม่มี request ไปที่ `hero-video.mp4` หรือ `hero3.png`
  - สไลด์ที่ 2 (วิดีโอตรง): มี `<video preload="none">` แต่ **0 request / 0 ไบต์**, `readyState = 0`, `networkState = 1`
  - กดปุ่มสไลด์ถัดไปไปสไลด์ที่ 3: จึงเกิด request `hero3.png` 1 ครั้ง (ไม่มีวิดีโอ)
  - การ์ดข่าว: ไม่มี `<video>` ในรายการข่าว, รูปเป็น `loading="lazy"`; iframe แผนที่มี `loading="lazy"`
  - ไม่มี console error
- **หน้า `/news` เปิดใหม่ (มีข่าว 26 รายการ รวม pinned, แกลเลอรีหลายรูป, แกลเลอรีที่มีวิดีโอ, และคลิปวิดีโอตรง):**
  - แสดง `แสดง 1–9 จาก 26 ข่าว`, ปุ่มหน้า `1, 2, 3`; REST `GET /rest/v1/news` 1 ครั้ง
  - Storage ที่โหลด: **เฉพาะรูปปก 8 รูป** (`n20` pinned, `n2`–`n8`); ข่าวปกวิดีโอตรง (`n1`) ไม่ถูกดาวน์โหลด (เป็น placeholder) และ **ไม่มี request ไปที่ `.mp4`, รูปแกลเลอรี (`g2`/`g3`) หรือรูปนอกหน้า**
  - เปิดรายละเอียดข่าว pinned (2 รูป): เปิดครั้งแรกไม่เกิด request ใหม่; กดถัดไปโหลดเฉพาะ `n20-g2.png` 1 ครั้ง
  - เปิดรายละเอียดข่าวที่ 2 (ปก + วิดีโอ + รูปที่ 3): เปิดครั้งแรก **0 request ใหม่** (แสดงปกกับ placeholder ตัวเลข), กดถัดไปไปวิดีโอ **0 request ใหม่** (`<video preload="none">`, `readyState = 0`), กดถัดไปไปรูปที่ 3 โหลดเฉพาะ `n2-g3.png` 1 ครั้ง, ย้อนกลับมาวิดีโอ **0 request ใหม่**
  - ไม่มี console error
- **หน้าแอดมิน (ใช้ mock admin session เฉพาะในเครื่องทดสอบ):**
  - `/dashboard/news`: แปะ URL ไฟล์ `.mp4` ในแท็บ “เพิ่มลิงก์ YouTube / URL” → ขึ้น toast `ไม่รองรับลิงก์ไฟล์วิดีโอโดยตรง` และไม่มีสื่อถูกเพิ่ม; เลือกไฟล์ `clip.mp4` ผ่าน input (ซึ่ง `accept` เฉพาะรูปภาพ) → ขึ้น toast `ไม่รองรับการอัปโหลดวิดีโอ (clip.mp4)` และ **ไม่มี request/Storage write ใด ๆ**; แปะ URL รูปภาพ → เพิ่มเข้าคลังสื่อได้; บันทึกข่าวใหม่พร้อม `facebook_embed` → `POST /rest/v1/news` payload มี `facebook_embed` (iframe HTML ครบ), `title`, `content`, `image_url`, `category`, `is_published`, modal ปิดและข่าวใหม่แสดงในลิสต์
  - `/dashboard/hero-slides`: สไลด์วิดีโอเดิมแสดงข้อความ `วิดีโอ (เปิดพรีวิวเพื่อเล่น)` และมี `<video>` ในหน้า **0 ตัว** (ไม่ดึง metadata); แปะ URL `.mp4` → ขึ้น toast `ไม่รองรับลิงก์ไฟล์วิดีโอโดยตรง` ไม่มี preview; เลือกไฟล์ `hero-clip.mp4` → ขึ้น toast `ไม่รองรับการอัปโหลดวิดีโอโดยตรง` และไม่มี Storage write; แปะลิงก์ YouTube → ผ่านและสร้าง iframe preview `https://www.youtube.com/embed/...`
  - หมายเหตุ: เป็นการทดสอบ UI/Service กับ mock เท่านั้น ยังไม่ใช่การทดสอบ flow แอดมินบน Supabase จริง (ติด 402)

### 3.3 การ push/deploy (21 ธันวาคม 2569)

- Commit `eb506b4d918e5f0138baded25909ea8221a89836` (`perf: reduce Supabase egress with paged news and on-demand media`) ถูก push ขึ้น `origin/main` แบบปกติ (ไม่ force push; คงประวัติเดิมรวม `b01a512` และ commit ก่อนหน้า)
- GitHub Actions workflow run `50749122190` (`Deploy web app to GitHub Pages`) สำเร็จ
- ตรวจ production `https://suwannaphum1310.github.io/P-BAC/`: ตอบ HTTP 200 และโหลดสคริปต์ `assets/index-DypY7BsF.js` ตรงกับไฟล์ที่ build ในเครื่อง; ตรวจในไฟล์ JS บน production พบข้อความ/คีย์ใหม่ (`ไม่รองรับลิงก์ไฟล์วิดีโอโดยตรง`, `ไม่รองรับการอัปโหลดวิดีโอโดยตรง`, `วิดีโอ (เปิดพรีวิวเพื่อเล่น)`, `facebook_embed`) แล้ว; `/P-BAC/news` ตอบ 200 และ `/P-BAC/sw.js` ตอบ 200 พร้อมกฎ `pbac-offloaded-media-v1` เดิม
- ตรวจ Supabase ซ้ำเมื่อ 21 ธ.ค. 2569 ~14:14 น. (เวลาไทย): `/auth/v1/settings` และ `/rest/v1/news` ยังตอบ HTTP **402** — ยังไม่ได้ทดสอบ flow ที่ต้องใช้ข้อมูลจริงบน production และยังไม่ได้รัน offload

## 4. ผลที่คาดว่าจะลดลงและข้อจำกัด

- การเปิด `/news` หนึ่งครั้งจากเดิมที่อาจดาวน์โหลดรูปทุกภาพในทุกข่าว (รวมแกลเลอรี/วิดีโอ) เหลือเพียงรูปปกของ 9 การ์ดในหน้าแรก และภาพ/วิดีโออื่นจะถูกโหลดเมื่อผู้ใช้เปิดดูหรือกดเล่นเท่านั้น
- หน้าแรกดาวน์โหลดเฉพาะสื่อของสไลด์แรก และไม่แตะไฟล์วิดีโอที่จัดเก็บไว้จนกว่าผู้ใช้จะกดเล่น ช่วยลดทั้ง egress ต่อการเข้าชมและป้องกันการเล่นวิดีโออัตโนมัติที่มองไม่เห็น
- รูป/เอกสารสาธารณะที่เคยโหลดแล้วจะถูกให้บริการจาก Service Worker cache (`CacheFirst`) ตามระยะที่ตั้งไว้ในระยะที่ 1; สื่อที่ path ไม่ซ้ำและมี `Cache-Control` 1 ปีจะถูก CDN/เบราว์เซอร์แคชซ้ำน้อยลง
- **ข้อจำกัด:** ไฟล์สื่อและวิดีโอเดิมขนาดใหญ่ที่อยู่ใน Supabase Storage ยังอยู่ที่เดิมและยังนับ egress เมื่อมีการเรียกใช้จริง จนกว่าจะรัน `scripts/offload-supabase-media.mjs` ได้หลัง Supabase กลับมาใช้งาน (และควรย้ายวิดีโอเดิมขึ้น YouTube แยกต่างหาก) — ขณะนี้ติด HTTP 402 จึงยังประเมินขนาด/จำนวนจริงไม่ได้
- เป้าหมายหลังรีเซ็ตรอบ 28 ธ.ค. 2569 คือควบคุมการใช้ไม่ให้เกิน ~3.5 GB/เดือน (จากโควตา Free 5 GB) และติดตาม Usage → Bandwidth/Storage สม่ำเสมอ; หากมีผู้ใช้จริงหลักพันต่อวันควรพิจารณา Pro หรือย้ายสื่อสาธารณะไป R2/CDN/GitHub Pages ตามที่วิเคราะห์ไว้

## 5. ขั้นตอนถัดไปเมื่อ Supabase กลับมาใช้งานได้

1. ตรวจ `/auth/v1/settings`, REST, Storage และ Edge Functions ว่าหลุด 402 แล้ว (รอบรีเซ็ต 28 ธ.ค. 2569 หรือหลังอัปเกรด Pro; เผื่อเวลารีเฟรช/delay)
2. ทดสอบ production: `/news` แบ่งหน้าและโหลดเฉพาะปก, หน้าแรกโหลดเฉพาะสไลด์แรก, กดเล่นวิดีโอเดิมจึงเริ่มโหลด, อัปโหลดรูปข่าว/hero แล้วตรวจ `Cache-Control` และขนาดไฟล์หลังบีบอัด, โหลดซ้ำแล้วไม่ยิง Supabase อีก
3. รัน `scripts/offload-supabase-media.mjs` แบบ audit → download → ตรวจ/commit/push/deploy → `--apply --confirm-deployed` ตามคู่มือในเอกสารระยะที่ 1
4. ตรวจ Supabase Reports/Logs หาวัตถุที่ถูกเรียกมากที่สุด ย้ายวิดีโอเดิมขึ้น YouTube และติดตาม egress รายวันจนกว่าจะมั่นใจว่าไม่เกินโควตา
