// Seed Facebook posts and fix existing news images in Supabase
// Run: node -e "import('file:///d:/Project Visual Studio Code - Google Antigravity/P-BAC_/src/scripts/seed-facebook-news.ts')"

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61552255512101';

const facebookPosts = [
  {
    title: '24 ตุลาคม 2569 ครบรอบ 1 ปี วันสวรรคต สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง',
    content: `วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต P-BAC

24 ตุลาคม 2569
ครบรอบ 1 ปี วันสวรรคต
สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง

ด้วยสำนึกในพระมหากรุณาธิคุณอันหาที่สุดมิได้
ข้าพระพุทธเจ้า คณะผู้บริหาร ครู นักเรียนและบุคลากรทางการศึกษา
วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต

ติดตามโพสต์นี้บน Facebook: ${FB_PAGE_URL}`,
    image_url: '/news/fb-post-24oct2569.png',
    category: 'Facebook',
    is_published: true,
    created_at: '2026-10-24T09:00:00+07:00',
  },
  {
    title: '23 ตุลาคม 2569 "วันปิยมหาราช" น้อมรำลึกในพระมหากรุณาธิคุณ พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว รัชกาลที่ 5',
    content: `23 ตุลาคม 2569
"วันปิยมหาราช"
น้อมรำลึกในพระมหากรุณาธิคุณ พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว รัชกาลที่ 5
แห่งราชวงศ์จักรี ผู้ทรงได้รับการถวายพระราชสมัญญานามว่า "สมเด็จพระปิยมหาราช" มีความหมายว่า "พระมหากษัตริย์ที่ทรงเป็นที่รักยิ่งของปวงชน"

ด้วยเกล้าด้วยกระหม่อม ขอเดชะ
ข้าพระพุทธเจ้า คณะผู้บริหาร ครู นักเรียนและบุคลากรทางการศึกษา
วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต

ติดตามโพสต์นี้บน Facebook: ${FB_PAGE_URL}`,
    image_url: '/news/fb-post-23oct2569.png',
    category: 'Facebook',
    is_published: true,
    created_at: '2026-10-23T09:00:00+07:00',
  },
  {
    title: 'วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต เปิดรับสมัครนักศึกษาใหม่ เรียนฟรี!! รอบโควตา (ปวช./ปวส.)',
    content: `วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต P-BAC
เปิดรับสมัครนักเรียน/นักศึกษาใหม่ เรียนฟรี!! รอบโควตา
(กู้ยืมเงินเพื่อการศึกษาตามระเบียบกองทุน)

สาขาวิชาที่เปิดสอน:
1. วิชาช่างยนต์
2. วิชาช่างอิเล็กทรอนิกส์
3. วิชาเทคโนโลยีธุรกิจดิจิทัล
4. วิชาการจัดการงานบริการสถานพยาบาล

สิทธิพิเศษ:
- ฟรี! ค่าบำรุงการศึกษา
- ฟรี! ชุดนักศึกษาและอุปกรณ์การเรียน

สมัครได้แล้ววันนี้ที่ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต หรือสมัครออนไลน์ผ่านเว็บไซต์
ติดต่อสอบถาม: 043-290-555
Facebook Page: ${FB_PAGE_URL}`,
    image_url: '/news/fb-banner-admission.png',
    category: 'รับสมัครนักศึกษา',
    is_published: true,
    created_at: '2026-10-20T10:00:00+07:00',
  },
  {
    title: 'เปิดรับสมัครนักเรียนใหม่ ปีการศึกษา 2569 โควตาพิเศษสำหรับผู้สมัครล่วงหน้า',
    content: `เปิดรับสมัครนักเรียนใหม่ ปีการศึกษา 2569 โควตารอบพิเศษ!
วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต

สอบถามรายละเอียดเพิ่มเติมทาง Facebook: ${FB_PAGE_URL}`,
    image_url: '/news/fb-feat-admission.png',
    category: 'ประชาสัมพันธ์',
    is_published: true,
    created_at: '2026-10-15T09:30:00+07:00',
  },
];

async function sync() {
  console.log('🔄 เริ่มซิงค์ข่าวสารจาก Facebook ลง Supabase...\n');

  // 1. Update existing null image_urls so they don't appear broken
  const defaultImages = [
    '/hero1.jpg',
    '/hero2.jpg',
    '/hero3.jpg',
  ];

  const { data: existingRows } = await supabase.from('news').select('id, title, image_url');
  if (existingRows) {
    for (let i = 0; i < existingRows.length; i++) {
      const row = existingRows[i];
      if (!row.image_url) {
        const fallbackImg = defaultImages[i % defaultImages.length];
        await supabase
          .from('news')
          .update({ image_url: fallbackImg })
          .eq('id', row.id);
        console.log(`🖼️ อัปเดตรูปภาพข่าวเดิม [${row.title.substring(0, 30)}...] -> ${fallbackImg}`);
      }
    }
  }

  // 2. Insert or update Facebook posts
  let added = 0;
  let skipped = 0;

  for (const post of facebookPosts) {
    const { data: existing } = await supabase
      .from('news')
      .select('id')
      .ilike('title', `%${post.title.substring(0, 25)}%`)
      .maybeSingle();

    if (existing) {
      console.log(`🔄 อัปเดตข้อมูลข่าวที่มีอยู่: ${post.title.substring(0, 40)}...`);
      await supabase
        .from('news')
        .update({
          content: post.content,
          image_url: post.image_url,
          category: post.category,
          is_published: post.is_published,
        })
        .eq('id', existing.id);
      skipped++;
      continue;
    }

    const { error } = await supabase
      .from('news')
      .insert([{
        title: post.title,
        content: post.content,
        image_url: post.image_url,
        category: post.category,
        is_published: post.is_published,
        created_at: post.created_at,
      }]);

    if (error) {
      console.error(`❌ เกิดข้อผิดพลาด: ${post.title.substring(0, 30)} -> ${error.message}`);
    } else {
      console.log(`✅ เพิ่มข่าวสารจาก Facebook สำเร็จ: ${post.title.substring(0, 50)}...`);
      added++;
    }
  }

  console.log(`\n🎉 เสร็จสิ้น! เพิ่มใหม่: ${added}, อัปเดต: ${skipped}`);
}

sync().catch(console.error);
