/**
 * Seed script — เพิ่มข้อมูลอาจารย์
 * รัน: npx tsx src/scripts/seed-teachers.ts
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://adqfgtizpkonkfpkaquk.supabase.co';
// ใช้ publishable key — ต้องปิด RLS หรือให้ policy allow public read
const SUPABASE_KEY = 'sb_publishable_LjgjQxFJ_HRjEhuLYrVMKA_BMvTlFVz';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const teachers = [
  { name: 'ผศ.ดร.สมชาย วงศ์สว่าง', email: 'somchai@pbac.ac.th', position: 'ผู้ช่วยศาสตราจารย์ ดร.', bio: 'อาจารย์ประจำสาขาช่างยนต์ มีประสบการณ์สอนมากกว่า 15 ปี เชี่ยวชาญด้านเครื่องยนต์ดีเซลและระบบขับเคลื่อนไฟฟ้า', education: 'ปริญญาเอก วิศวกรรมเครื่องกล ม.ขอนแก่น\nปริญญาโท วิศวกรรมยานยนต์ ม.เทคโนโลยีสุรนารี', specialization: 'เครื่องยนต์ดีเซล, ระบบไฮบริด', avatar_url: null, is_active: true, display_order: 1 },
  { name: 'รศ.ดร.สมหญิง รักเรียน', email: 'somying@pbac.ac.th', position: 'รองศาสตราจารย์ ดร.', bio: 'อาจารย์ประจำสาขาช่างอิเล็กทรอนิกส์ เชี่ยวชาญด้าน IoT และระบบฝังตัว', education: 'ปริญญาเอก วิศวกรรมไฟฟ้า ม.ขอนแก่น\nปริญญาโท อิเล็กทรอนิกส์ ม.มหิดล', specialization: 'IoT, ระบบฝังตัว', avatar_url: null, is_active: true, display_order: 2 },
  { name: 'อ.วิชัย พิทักษ์สันต์', email: 'wichai@pbac.ac.th', position: 'อาจารย์', bio: 'อาจารย์ประจำสาขาเทคโนโลยีธุรกิจดิจิทัล ผู้เชี่ยวชาญด้าน e-commerce และการตลาดดิจิทัล', education: 'ปริญญาโท เทคโนโลยีสารสนเทศ ม.ขอนแก่น', specialization: 'Web Development, E-commerce', avatar_url: null, is_active: true, display_order: 3 },
  { name: 'อ.พิมพ์ใจ สุขสวัสดิ์', email: 'pimjai@pbac.ac.th', position: 'อาจารย์', bio: 'อาจารย์ประจำสาขาการจัดการงานบริการสถานพยาบาล ประสบการณ์ทำงานรพ. 10 ปี', education: 'ปริญญาโท การบริหารโรงพยาบาล ม.ขอนแก่น', specialization: 'ระบบเวชระเบียน, โรงพยาบาลอัจฉริยะ', avatar_url: null, is_active: true, display_order: 4 },
  { name: 'ผศ.ดร.ธนวัฒน์ ใจกว้าง', email: 'thanawat@pbac.ac.th', position: 'ผู้ช่วยศาสตราจารย์ ดร.', bio: 'อาจารย์ประจำสาขาช่างยนต์ เชี่ยวชาญด้านพลังงานทดแทนและยานยนต์ไฟฟ้า', education: 'ปริญญาเอก วิศวกรรมพลังงาน ม.เทคโนโลยีพระจอมเกล้าธนบุรี', specialization: 'ยานยนต์ไฟฟ้า, พลังงานทดแทน', avatar_url: null, is_active: true, display_order: 5 },
  { name: 'อ.สุภาพร ดีอุดม', email: 'supaporn@pbac.ac.th', position: 'อาจารย์', bio: 'อาจารย์ประจำสาขาช่างอิเล็กทรอนิกส์ เชี่ยวชาญด้านหุ่นยนต์และ AI ประยุกต์', education: 'ปริญญาโท วิศวกรรมคอมพิวเตอร์ ม.เทคโนโลยีสุรนารี', specialization: 'หุ่นยนต์, AI, Machine Learning', avatar_url: null, is_active: true, display_order: 6 },
  { name: 'อ.ดร.ประเสริฐ มั่นคง', email: 'prasert@pbac.ac.th', position: 'อาจารย์ ดร.', bio: 'อาจารย์อาวุโสประจำสาขาเทคโนโลยีธุรกิจดิจิทัล ประสบการณ์ 20 ปี', education: 'ปริญญาเอก เทคโนโลยีสารสนเทศ ม.ขอนแก่น', specialization: 'Cybersecurity, โครงข่าย, Cloud', avatar_url: null, is_active: true, display_order: 7 },
  { name: 'อ.นภา สดใส', email: 'napha@pbac.ac.th', position: 'อาจารย์', bio: 'อาจารย์ประจำสาขาการจัดการงานบริการสถานพยาบาล', education: 'ปริญญาโท สาธารณสุขศาสตร์ ม.มหิดล', specialization: 'คุณภาพโรงพยาบาล, สุขอนามัย', avatar_url: null, is_active: true, display_order: 8 },
];

async function main() {
  console.log('🌱 Seeding teachers...');

  // Insert teachers
  // ลบข้อมูลเก่าก่อน
  await supabase.from('teachers').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  const { data: inserted, error: insertErr } = await supabase.from('teachers').insert(teachers).select('id, name');
  if (insertErr) { console.error('Insert error:', insertErr); process.exit(1); }
  console.log(`✅ Inserted ${inserted?.length} teachers`);

  if (!inserted || inserted.length === 0) { console.log('No teachers inserted'); return; }

  console.log('🎉 Done!');
}

main();
