import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adqfgtizpkonkfpkaquk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const updates = [
  { match: '24 ตุลาคม', image_url: '/news/fb_hd_4.jpg' },
  { match: '23 ตุลาคม', image_url: '/news/fb_hd_7.jpg' },
  { match: 'เรียนฟรี!! รอบโควตา', image_url: '/news/fb_hd_8.jpg' },
  { match: 'โควตาพิเศษสำหรับผู้สมัครล่วงหน้า', image_url: '/news/pbac_quota_full.jpg' },
  { match: 'ประกาศกำหนดการรับสมัครนักศึกษาใหม่', image_url: '/news/pbac_report_full.jpg' },
  { match: 'คว้าแชมป์การแข่งขันทักษะวิชาชีพ', image_url: '/news/pbac_graduation_ceremony.jpg' },
  { match: 'เทคโนโลยีธุรกิจดิจิทัลยุคใหม่', image_url: '/news/pbac_campus_hall.jpg' },
  { match: 'ถวายพระพรชัยมงคล', image_url: '/news/fb_hd_1.jpg' },
  { match: 'การประชุมเชิงปฏิบัติการพัฒนาหลักสูตร', image_url: '/news/fb_hd_2.jpg' },
  { match: 'เตรียมความพร้อมสู่โลกการทำงาน', image_url: '/news/fb_hd_5.jpg' },
  { match: 'บรรยากาศการเรียนการสอนภาคปฏิบัติ', image_url: '/news/fb_hd_9.jpg' },
  { match: 'พิธีไหว้ครู', image_url: '/news/fb_hd_10.jpg' },
  { match: 'Roadshow', image_url: '/news/pbac_campus_main.jpg' },
  { match: 'สานสัมพันธ์ครอบครัว P-BAC', image_url: '/news/fb_hd_11.jpg' },
  { match: 'Skills Workshop', image_url: '/news/pbac_admission_1920.jpg' },
];

async function updateAllImages() {
  console.log('🔄 กำลังอัปเดตรูปภาพข่าวสารทุกรายการเป็นภาพ HD ต้นฉบับคมชัดสูงสุด...\n');

  const { data: rows, error } = await supabase.from('news').select('id, title, image_url');
  if (error) {
    console.error('Error fetching news:', error.message);
    return;
  }

  for (const row of rows) {
    let matchedImg = null;
    for (const u of updates) {
      if (row.title.includes(u.match)) {
        matchedImg = u.image_url;
        break;
      }
    }

    if (matchedImg) {
      const { error: updateErr } = await supabase
        .from('news')
        .update({ image_url: matchedImg })
        .eq('id', row.id);

      if (updateErr) {
        console.error(`❌ ไม่สามารถอัปเดต [${row.title}]: ${updateErr.message}`);
      } else {
        console.log(`✅ อัปเดตรูปภาพคมชัด: [${row.title.substring(0, 35)}...] -> ${matchedImg}`);
      }
    } else {
      console.log(`ℹ️ ไม่ตรงกับเงื่อนไข: [${row.title.substring(0, 35)}...] (คงเดิม: ${row.image_url})`);
    }
  }

  console.log('\n🎉 อัปเดตรูปภาพทั้งหมดเสร็จสิ้น!');
}

updateAllImages().catch(console.error);

