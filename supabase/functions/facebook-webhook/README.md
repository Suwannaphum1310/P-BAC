# Facebook → P-BAC ผ่าน Make.com

ฟังก์ชันนี้รับ POST จาก Make.com เท่านั้น ไม่ใช่ callback สำหรับ Meta โดยตรง
ใช้ตาราง news และ unique index ของ facebook_post_id เดิม ตรวจว่ามี facebook_embed ก่อนเปิดใช้งาน

1. ให้ Make เฝ้าดูโพสต์ที่เผยแพร่โดยเพจวิทยาลัยเท่านั้น กรองโพสต์ผู้เยี่ยมชมและฉบับร่างออก
2. เลือกวิธีส่งรูป
   - แนะนำให้ Make รวม URL ภาพจากทุกหน้าและทุก subattachment ของโพสต์เดียวกันเป็น photos ตามลำดับ ส่งครั้งเดียวต่อโพสต์ ไม่ส่งแยกทีละภาพ
   - หรือส่ง attachments.data พร้อม subattachments.data และ media.image.src ที่ครบทุกหน้า
   - หาก Make ส่งเพียง full_picture ให้ผู้ดูแลตั้ง FACEBOOK_PAGE_ACCESS_TOKEN ใน Edge Function Secrets เองเพื่อให้ฟังก์ชันอ่าน Graph API v27.0 /{post-id}/attachments เมื่อไม่มี photos ต้องใช้สิทธิ์อ่านโพสต์เพจ หากไม่ได้ตั้งจะใช้ข้อมูลที่ Make ส่งเท่านั้น
3. ตั้ง FACEBOOK_WEBHOOK_SECRET ใน Edge Function Secrets ให้ตรงกับ x-webhook-secret ในการเชื่อมต่อที่เก็บข้อมูลลับของ Make ฟังก์ชันปฏิเสธเมื่อไม่ได้ตั้ง ห้ามส่ง service role ให้ Make ตรวจการยืนยันตัวตนที่ gateway ตามการตั้งค่าเดิมด้วย
4. หลังอนุมัติให้ deploy เฉพาะ facebook-webhook ตั้ง Make ส่ง JSON ไปยัง /functions/v1/facebook-webhook และเปิด schedule พร้อมแจ้งเตือนเมื่อไม่สำเร็จ

ตัวอย่างข้อมูลจำลอง

```json
{
  "post_id": "123_456",
  "message": "กิจกรรมวิทยาลัย",
  "created_time": "2026-12-28T09:00:00+07:00",
  "permalink_url": "https://www.facebook.com/123/posts/456",
  "photos": ["https://example.org/1.jpg", "https://example.org/2.jpg"]
}
```

ใช้ post_id แบบข้อความให้ตรงกันทุกครั้ง ใช้เฉพาะ URL สาธารณะ HTTPS ที่อนุญาตให้เผยแพร่ ห้ามใส่ข้อมูลลับใน URL
ทดสอบด้วยเพจทดสอบก่อน เปิด / และ /news ตรวจรูปแรกและรูปสุดท้าย ส่งซ้ำแล้วต้องมีข่าวเดียว
201 คือสร้างใหม่ 200 คือข้ามหรือเพิ่มรูป 400 ให้ตรวจ payload และการแบ่งหน้า 401 ตรวจการยืนยันตัวตน 502 ตรวจสิทธิ์เพจและฐานข้อมูล
การนำเข้าย้อนหลังต้องส่งโพสต์เดิมอีกครั้ง อัลบั้มที่ยาวกว่าเดิมจะแทนที่รายการรูปทั้งหมดเฉพาะข่าว source facebook
ฟังก์ชันไม่ซิงค์การลบ การแก้ข้อความ หรือการเปลี่ยน URL จำนวนเท่าเดิม URL จาก CDN อาจหมดอายุ ไม่มีการคัดลอกรูปเข้า Storage

ทดสอบในเครื่องด้วย Node 24 จากโฟลเดอร์หลัก `node --test supabase/functions/facebook-webhook/album.test.mjs`
