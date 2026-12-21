# มาตรการป้องกัน Supabase egress quota — P-BAC Portal (20 ธันวาคม 2569)

> มาตรการลด egress เพิ่มเติมระยะที่ 2 (21 ธันวาคม 2569): ดู [`2026-12-21-supabase-egress-phase2.md`](./2026-12-21-supabase-egress-phase2.md) (pagination `/news`, โหลดเฉพาะปก/สไลด์ที่แสดง, วิดีโอ click-to-play, บล็อกอัปโหลดวิดีโอตรง)

## 1. อาการและสถานะปัจจุบัน

- โปรเจกต์ Supabase `adqfgtizpkonkfpkaquk` (Free plan) ถูกจำกัดบริการและตอบ HTTP **402** กับทุก endpoint ที่ทดสอบ (`/auth/v1/settings`, `/rest/v1/*`, `/storage/v1/object/public/*`, `/functions/v1/*`) โดยข้อความ:
  `Service for this project is restricted due to the following violations: exceed_cached_egress_quota. The project owner must upgrade their plan or remove spend caps to restore service.`
- ระหว่างที่ยังถูกจำกัด ฟีเจอร์ที่พึ่ง Supabase (ล็อกอิน ฐานข้อมูลข่าว/เอกสาร การอัปโหลด) จะใช้งานไม่ได้จนกว่าจะถึงรอบ billing รีเซ็ตหรือ Supabase ยกเลิกข้อจำกัดให้ (มีรายงานใน Supabase GitHub issue ว่าอาจใช้เวลาถึงประมาณ 48 ชั่วโมงหลังรอบรีเซ็ต แม้มาตรวัดจะกลับเป็น 0 แล้วก็ตาม)
- **ยังไม่ถือว่าเหตุขัดข้องนี้แก้เสร็จบน production** และยังไม่ได้ทดสอบ production ซ้ำหลังแก้โค้ดในรอบนี้

## 2. สาเหตุในโค้ดเดิมที่ทำให้เปลือง egress

1. รูปข่าว/hero/คณะกรรมการถูกอัปโหลดขนาดเต็มสูงสุด 2560px คุณภาพ 0.88 โดยไม่จำกัดขนาดไฟล์ต่อรูป
2. อัปโหลดไป public bucket `applications` โดยตั้ง `cacheControl: '3600'` (1 ชั่วโมง) หรือไม่ระบุเลย
3. รูปโปรไฟล์ใช้ path เดิม `${userId}/avatar.${ext}` แบบ `upsert: true` พร้อมเติม `?t=Date.now()` ทำให้แคชใช้ซ้ำไม่ได้
4. Service Worker (Workbox) เดิมมีกฎ `^https://.*\.supabase\.co/.*` → `NetworkOnly` เพียงกฎเดียว ทำให้รูปสาธารณะที่ผู้ใช้เห็นซ้ำถูกดาวน์โหลดจาก Supabase ใหม่ทุกครั้ง
5. ยังมีสื่อสาธารณะเดิมที่อัปโหลดไว้ก่อนหน้านี้อยู่ใน Supabase Storage (ไม่ทราบจำนวน/ขนาดจริงจนกว่าจะเข้า API ได้)

## 3. การเปลี่ยนแปลงในโค้ด

### 3.1 ย่อ/บีบอัดรูปก่อนอัปโหลด (`src/utils/mediaUtils.ts`)

- `optimizeImageForUpload(file, preset)`:
  - ย่อด้านยาวสุดตาม preset, เข้ารหัส WebP เมื่อเบราว์เซอร์รองรับ (fallback JPEG), ลดคุณภาพและขนาดเป็นรอบจนไม่เกินเพดาน bytes
  - คง GIF / APNG / SVG ต้นฉบับทุกไบต์ (แอนิเมชันและเวกเตอร์ไม่ถูก rasterize)
  - ไฟล์ที่ไม่ใช่รูปภาพ (เช่น วิดีโอ) จะไม่ถูกเรียกผ่านฟังก์ชันนี้
- `IMAGE_UPLOAD_PRESETS`:

| Preset | ด้านยาวสุด | คุณภาพเริ่มต้น | เพดานไฟล์ | ด้านต่ำสุดเมื่อต้องย่อซ้ำ |
|---|---:|---:|---:|---:|
| `news` | 1600px | 0.82 | 600 KB | 960px |
| `hero` | 1920px | 0.84 | 800 KB | 1024px |
| `committeeAvatar` | 512px | 0.82 | 150 KB | 256px |
| `profileAvatar` | 512px | 0.82 | 150 KB | 256px |

- `PUBLIC_MEDIA_CACHE_CONTROL = '31536000'` (1 ปี) ใช้กับ object ที่มี path ไม่ซ้ำเท่านั้น
- `compressImageClientSide` ยังคงมีไว้เป็น wrapper เดิมเพื่อความเข้ากันได้

### 3.2 จุดอัปโหลดสาธารณะ

| ไฟล์ | การเปลี่ยนแปลง |
|---|---|
| `src/pages/admin/AdminNews.tsx` | ใช้ preset `news`; path `news/<timestamp>_<random>.<ext>`; `cacheControl: '31536000'`; คง GIF/SVG/วิดีโอเดิม |
| `src/services/heroSlideService.ts` | ใช้ preset `hero`; กำหนด `contentType` ตามชนิดจริง; `cacheControl: '31536000'`; path ไม่ซ้ำ; ขนาดที่บันทึกเป็นขนาดไฟล์หลังบีบอัด |
| `src/services/committeeService.ts` | ใช้ preset `committeeAvatar`; `cacheControl: '31536000'`; `contentType`; path ไม่ซ้ำ; fallback base64 เดิมยังอยู่ |
| `src/contexts/AuthContext.tsx` (`uploadAvatar`) | ใช้ preset `profileAvatar`; เปลี่ยนจาก path เดิม + `upsert: true` + `?t=` เป็น path ไม่ซ้ำ `avatar_<timestamp>_<random>.<ext>` + `upsert: false` + `cacheControl: '31536000'`; บันทึก `avatar_url` เป็น public URL ตรง ๆ |
| `src/services/documentService.ts` | path ไม่ซ้ำขึ้น (เพิ่ม random suffix) และ `cacheControl: '31536000'` |

**สิ่งที่คงเดิมโดยตั้งใจ:**
- `src/pages/Register.tsx` อัปโหลดเอกสารผู้สมัคร (PII) ไป private bucket `application-documents` โดยไม่บีบอัด/ไม่เปลี่ยนคุณภาพ
- `src/services/appUpdateService.ts` อัปโหลด release JSON (`version.json`) ด้วย `cacheControl: '0'` เพราะต้องเป็นข้อมูลล่าสุดเสมอ
- วิดีโอที่เก็บไว้ไม่ถูกแก้ไข/ย้ายเนื้อหา; ไม่มี Supabase Image Transformation (ต้องใช้ Pro plan)

### 3.3 PWA / Service Worker (`vite.config.ts`)

เพิ่ม `runtimeCaching` โดยเรียงลำดับก่อนกฎ `NetworkOnly` ของ Supabase:

1. `/media/offloaded/...` (ไฟล์ที่ย้ายมาเว็บเอง) → `CacheFirst`, cache `pbac-offloaded-media-v1`, สูงสุด 300 รายการ/1 ปี, `purgeOnQuotaError: true`
2. `https://<project>.supabase.co/storage/v1/(object|render/image)/public/(applications|avatars)/...` เฉพาะนามสกุลรูป (`avif|webp|png|jpe?g|gif|svg`) → `CacheFirst`, cache `supabase-public-images-v1`, สูงสุด 200 รายการ/1 ปี (จำกัดเฉพาะ 2 bucket สาธารณะของระบบ; ไม่แตะ `application-documents`)
3. `.../storage/v1/object/public/applications/...` เฉพาะเอกสาร (`pdf|docx?|xlsx?|pptx?|zip|txt|csv`) → `CacheFirst`, cache `supabase-public-documents-v1`, สูงสุด 30 รายการ/60 วัน
4. `^https://.*\.supabase\.co/.*` → `NetworkOnly` (auth, REST, functions, private/signed URL, วิดีโอ และอื่น ๆ)

ทั้งสามกฎมี `cacheableResponse: { statuses: [0, 200] }` และ `expiration` (compile เป็น `CacheableResponsePlugin` + `ExpirationPlugin` ใน `dist/sw.js` แล้ว) และเพิ่ม `globIgnores: ["media/offloaded/**"]` เพื่อไม่ให้ไฟล์ที่ย้ายมาใหม่ถูก precache ตอนติดตั้ง PWA (จะถูกแคชเมื่อเปิดดูครั้งแรกแทน)

### 3.4 การแสดงผล/base path

- เพิ่ม `withBase(...)` กับรูป/สื่อที่อาจเป็น path ในเครื่อง (`/media/offloaded/...`) ในหน้าแรก หน้า teachers/teacher detail, โปรไฟล์, หน้าผู้ดูแล (ข่าว/คณะกรรมการ/กิจกรรม), เอกสารนักศึกษา/อาจารย์/ดาวน์โหลด และ thumbnail ต่าง ๆ เพื่อให้ทำงานใต้ `/P-BAC/` ได้; URL ภายนอก (Supabase, YouTube, blob/data) ไม่ถูกเปลี่ยน
- `src/utils/fileDownload.ts` resolve path ในเครื่องด้วย `withBase` ก่อน fetch; `TeacherDocuments.handleCopyLink` ใช้ `siteUrl(...)` กับ path ในเครื่อง
- เพิ่ม `decoding="async"` กับรูปการ์ด/hero (ยังคง lazy loading เดิม)

## 4. ขั้นตอนย้ายสื่อเดิมออกจาก Supabase (`scripts/offload-supabase-media.mjs`)

สคริปต์อ่าน/แก้เฉพาะคอลัมน์สื่อสาธารณะในตาราง `news` (`image_url`, `facebook_embed`), `hero_slides` (`media_url`), `documents` (`file_url`), `profiles` (`avatar_url`), `teachers` (`avatar_url`) โดย **ไม่แตะ** ตารางผู้สมัครหรือ bucket `application-documents`; ข้ามไฟล์วิดีโออัตโนมัติ (ควรมีย้ายวิดีโอไป YouTube/ที่อื่นแยกต่างหาก) และไม่ลบไฟล์เดิมใน Supabase Storage (เก็บไว้เป็น backup ก่อน)

> หมายเหตุ: คณะกรรมการในหน้า `/teachers` บางส่วนเก็บใน `localStorage` ของเบราว์เซอร์ ไม่ได้อยู่ในฐานข้อมูล จึงไม่อยู่ในสคริปต์นี้ — รูปคณะกรรมการที่อัปโหลดใหม่จะถูกบีบอัด/แคชแล้ว ส่วนข้อมูลเดิมให้ตรวจผ่านหน้า Admin หรือล้างข้อมูลตัวอย่างก่อนใส่ข้อมูลจริง

### ขั้นตอน (ทำเมื่อ Supabase กลับมาใช้งานได้และได้รับอนุมัติ)

1. ตั้งค่า service role key เฉพาะใน shell ปัจจุบัน (ห้ามใส่ `.env` หรือ commit):
   ```powershell
   $env:SUPABASE_SERVICE_ROLE_KEY = "<service-role-key>"
   ```
2. ตรวจแบบอ่านอย่างเดียว (ไม่เขียนไฟล์/ไม่แก้ฐานข้อมูล):
   ```powershell
   node scripts/offload-supabase-media.mjs
   ```
   ดูจำนวนไฟล์ต่อ bucket, ขนาดรวม และ URL ตัวอย่าง; ถ้าต้องการไฟล์ SQL ไว้ตรวจ ให้เพิ่ม `--sql C:\path\out\offload.sql` (ไฟล์นี้มี URL สื่อสาธารณะ ไม่ควร commit)
3. ดาวน์โหลดไฟล์ลง `public/media/offloaded/` (ไม่แก้ฐานข้อมูล):
   ```powershell
   node scripts/offload-supabase-media.mjs --download
   ```
   ถ้ามีไฟล์ใหญ่กว่า 25MB จะถูกข้าม (ปรับได้ด้วย `--max-mb <ตัวเลข>`)
4. ตรวจไฟล์ใน `public/media/offloaded/`, commit และ push ขึ้น `main`, รอ GitHub Actions deploy สำเร็จ และเปิดเว็บตรวจว่าไฟล์ `/P-BAC/media/offloaded/...` โหลดได้ (HTTP 200)
5. จึงอัปเดตฐานข้อมูลให้ชี้ไป path ใหม่ (ต้องมีไฟล์ staged ครบและระบุธงยืนยัน):
   ```powershell
   node scripts/offload-supabase-media.mjs --apply --confirm-deployed
   ```
   ถ้าไฟล์ใดยังไม่มีในเครื่อง สคริปต์จะไม่แก้ฐานข้อมูลเลย
6. ลบ `SUPABASE_SERVICE_ROLE_KEY` ออกจาก shell (`Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY`), ตรวจหน้าเว็บว่าไม่มีการเรียก `/storage/v1/object/public/...` จากสื่อที่ย้ายแล้ว และตรวจ Network/Console ว่าไม่มี error
7. หลังตรวจครบตามระยะเวลาหนึ่ง จึงค่อยพิจารณาลบไฟล์เดิมใน Supabase Storage (ต้องได้รับอนุมัติ)

## 4.1 สถานะการ push/deploy ล่าสุด (20 ธ.ค. 2569)

- Commit `ab65f9995c6205dd7271c5ebee988da707651e27` (`fix: prevent Supabase cached egress quota exhaustion`) ถูก push ขึ้น `origin/main` แล้วโดยไม่ force push (คงประวัติเดิมรวม `b01a512`)
- GitHub Actions workflow run `50604256621` (`Deploy web app to GitHub Pages`) สำเร็จ; ตรวจไฟล์จริงบน production `https://suwannaphum1310.github.io/P-BAC/sw.js` แล้วมีกฎ `pbac-offloaded-media-v1`, `supabase-public-images-v1`, `supabase-public-documents-v1` เรียงก่อน `NetworkOnly` ของ Supabase; `/P-BAC/` และ `/P-BAC/manifest.webmanifest` ตอบ HTTP 200
- ตรวจ Supabase เมื่อ 20 ธ.ค. 2569 ~15:54 น. (เวลาไทย) ยังตอบ HTTP **402** `exceed_cached_egress_quota` — ยังไม่ได้ทดสอบ flow ที่ต้องใช้ Supabase บน production และยังไม่ได้รัน offload กับข้อมูลจริง

## 5. ผลทดสอบในเครื่องพัฒนา (20 ธ.ค. 2569)

- `npx tsc --noEmit`: ผ่าน
- `npm run build` (base `/`): ผ่าน; `VITE_BASE_PATH=/P-BAC/ npm run build`: ผ่าน
- ตรวจ `dist/sw.js`: มีกฎ `CacheFirst` 3 กฎ (offloaded + public images + public documents) พร้อม `CacheableResponsePlugin`/`ExpirationPlugin` อยู่ก่อน `NetworkOnly` ของ Supabase; manifest/`navigateFallback` อยู่ใต้ `/P-BAC/`; ไม่มีไฟล์ offloaded ถูก precache (ยังไม่มีไฟล์จริง)
- ทดสอบ `optimizeImageForUpload` ใน Chromium (Vite dev server):
  - PNG 2400×1600 (~644 KB) → WebP 1600×1067 (~228 KB) ผ่าน preset `news`
  - PNG noise 1600×1067 (~4.64 MB) → WebP 960×640 (~327 KB) ถึงเพดาน 600 KB โดยลดขนาดเป็นรอบ
  - preset `profileAvatar` → WebP 512×341 (~71 KB) ถึงเพดาน 150 KB
  - GIF และ SVG คงไฟล์ต้นฉบับทุกไบต์ (`optimized: false`, same object/bytes)
  - ไฟล์ non-image ถูก reject
- ทดสอบสคริปต์ offload ด้วย mock HTTP server ในเครื่อง: audit อ่านอย่างเดียวและสร้าง SQL preview ได้; `--apply` โดยไม่มี `--confirm-deployed` ถูกปฏิเสธ (exit 1); `--apply --confirm-deployed` ขณะไม่มีไฟล์ staged ถูกปฏิเสธโดยไม่มีการ PATCH; `--download` ดาวน์โหลดไฟล์ลงเครื่องโดยไม่แตะฐานข้อมูล (ชื่อไฟล์ไทย/อักขระพิเศษถูกแปลงเป็น ASCII พร้อม hash ท้ายชื่อเพื่อไม่ให้ชนกัน) แล้ว `--apply --confirm-deployed` จึง PATCH เฉพาะคอลัมน์ที่กำหนดได้ถูกต้อง; กรณีอ่านตารางไม่ได้ (เช่น Supabase ตอบ 402) สคริปต์จบด้วย exit 1 และไม่รายงานว่า "ไม่มีไฟล์" — ยังไม่ได้รันกับ Supabase จริงเพราะ HTTP 402

## 6. งานที่ยังค้าง

- [x] Push/deploy การเปลี่ยนแปลงรอบนี้ขึ้น production — commit `ab65f9995c6205dd7271c5ebee988da707651e27`, workflow run `50604256621` สำเร็จ, ตรวจ `sw.js` บน production แล้ว (20 ธ.ค. 2569)
- [ ] เมื่อ Supabase กลับมาใช้งานได้: ทดสอบ `/auth/v1/settings`, ล็อกอิน Admin/นักศึกษา, อัปโหลดรูปข่าว/hero/โปรไฟล์, ตรวจ Cache-Control ของไฟล์ใหม่ และตรวจว่าโหลดซ้ำไม่ยิง Supabase อีก (จาก Service Worker cache)
- [ ] รัน `scripts/offload-supabase-media.mjs` ตามขั้นตอนข้อ 4 (หลังได้รับอนุมัติ) และตรวจ production ซ้ำ
- [ ] ทดสอบ flow Admin/อาจารย์ C3 ตามเช็กลิสต์ (ต้องมีบัญชี Admin/อาจารย์)
- [ ] ติดตาม Usage → Bandwidth/Storage ใน Supabase Dashboard และพิจารณาลบไฟล์เก่าที่ไม่ได้ใช้หลังตรวจสอบแล้ว
