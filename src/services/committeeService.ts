import { supabase } from '@/integrations/supabase/client';
import { optimizeImageForUpload, PUBLIC_MEDIA_CACHE_CONTROL } from '@/utils/mediaUtils';

export interface CommitteeCategory {
  id: string;
  nameTh: string;
  nameEn?: string;
  orderNumber?: string;
  description?: string;
  officialRef?: string;
  badgeColor?: string;
  displayOrder?: number;
}

export interface CommitteeMember {
  id: string;
  name: string;
  categoryId: string; // e.g. 'directing'
  categoryName: string; // e.g. 'คณะกรรมการอำนวยการ'
  committeeRole: string; // e.g. 'ประธานกรรมการ', 'รองประธานกรรมการ', 'กรรมการ', 'กรรมการและเลขานุการ'
  orderNumber?: string; // e.g. '๑.๑', '๑.๒'
  collegePosition?: string; // e.g. 'ผู้อำนวยการวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต'
  department?: string; // e.g. 'ฝ่ายบริหาร', 'สาขาวิชาช่างยนต์'
  avatarUrl?: string;
  phone?: string;
  email?: string;
  duties?: string;
  displayOrder: number;
  isActive: boolean;
  /** true = ข้อมูลตัวอย่างเพื่อสาธิตการทำงานของระบบ (ไม่ใช่ข้อมูลบุคลากรจริง) */
  isDemo?: boolean;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_COMMITTEE_CATEGORIES: CommitteeCategory[] = [
  {
    id: 'board',
    nameTh: 'คณะกรรมการบริหารสถานศึกษา',
    nameEn: 'Institutional Board of Directors',
    orderNumber: '',
    description: 'คณะกรรมการบริหารสถานศึกษาชุดปัจจุบัน ตามที่ตราสารจัดตั้งของสถานศึกษากำหนด (เอกสารข้อมูลพื้นฐาน วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต หน้า 9)',
    officialRef: 'เอกสารข้อมูลพื้นฐาน หน้า 9',
    badgeColor: 'border-[#8b0000]/40 bg-[#8b0000]/10 text-[#8b0000] dark:text-amber-400',
    displayOrder: 0,
  },
  {
    id: 'directing',
    nameTh: 'คณะกรรมการอำนวยการ',
    nameEn: 'Directing Committee',
    orderNumber: '๑',
    description: 'หน้าที่อำนวยการ ให้คำปรึกษาเสนอแนะ อำนวยความสะดวกและสนับสนุนการดำเนินกิจกรรมแก่คณะกรรมการการดำเนินการ และเจ้าหน้าที่ฝ่ายต่างๆ เพื่อให้งานดำเนินสำเร็จบรรลุวัตถุประสงค์ ติดตามผล และร่วมแก้ไขปัญหาที่อาจจะเกิดขึ้น ด้วยความเรียบร้อยและมีประสิทธิภาพ',
    officialRef: '',
    badgeColor: 'border-amber-500/40 bg-amber-500/10 text-amber-500',
    displayOrder: 1,
  },
  {
    id: 'operations',
    nameTh: 'คณะกรรมการดำเนินการ',
    nameEn: 'Operations Committee',
    orderNumber: '๒',
    description: 'หน้าที่ติดต่อประสานงานเกี่ยวกับการจัดกิจกรรม จัดเตรียมเอกสาร จัดสถานที่กองอำนวยการ แผนผังค่าย และประสานงานกับครูหรือเจ้าหน้าที่และควบคุมการดำเนินกิจกรรมให้เป็นไปด้วยความเรียบร้อย',
    officialRef: '',
    badgeColor: 'border-blue-500/40 bg-blue-500/10 text-blue-500',
    displayOrder: 2,
  },
  {
    id: 'scout_commanders',
    nameTh: 'คณะกรรมการผู้บังคับการค่ายและผู้กำกับการกองลูกเสือวิสามัญ',
    nameEn: 'Camp Commanders & Scout Leaders',
    orderNumber: '๓',
    description: 'หน้าที่ควบคุม ดูแลความเรียบร้อย ความปลอดภัยและให้คำปรึกษาในการทำกิจกรรมลูกเสือวิสามัญ',
    officialRef: '',
    badgeColor: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500',
    displayOrder: 3,
  },
  {
    id: 'scout_patrol_leaders',
    nameTh: 'ผู้กำกับประจำกองลูกเสือวิสามัญ',
    nameEn: 'Troop Section Leaders',
    orderNumber: '๔',
    description: 'หน้าที่ให้คำปรึกษากับลูกเสือ ตรวจสอบเรื่องความปลอดภัยในการวางเต็นท์ที่พัก ที่ประกอบอาหาร ดูแลลูกเสือ และสำรวจรายชื่อของลูกเสือพร้อมทั้งรับลงทะเบียน',
    officialRef: '',
    badgeColor: 'border-purple-500/40 bg-purple-500/10 text-purple-500',
    displayOrder: 4,
  },
  {
    id: 'facilities_media',
    nameTh: 'คณะกรรมการฝ่ายอาคารสถานที่และบันทึกภาพ',
    nameEn: 'Facilities & Media Documentation',
    orderNumber: '๕',
    description: 'หน้าที่จัดเตรียมสถานที่ ป้าย ซุ้ม พื้นที่ฝึกและฐานบุกเบิก สถานที่จัดเตรียมอาหาร ห้องน้ำ และบันทึกภาพตลอดการจัดกิจกรรม',
    officialRef: '',
    badgeColor: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-500',
    displayOrder: 5,
  },
  {
    id: 'ceremony',
    nameTh: 'คณะกรรมการฝ่ายพิธีการและลอดซุ้มหัวเสือ',
    nameEn: 'Ceremony & Tiger Arch Protocol',
    orderNumber: '๖',
    description: 'หน้าที่ควบคุมดูแลลูกเสือวิสามัญให้อยู่ในระเบียบวินัย ร่วมเปิดประชุมกองและกิจกรรมนันทนาการลอดซุ้มหัวเสือ',
    officialRef: '',
    badgeColor: 'border-red-500/40 bg-red-500/10 text-red-500',
    displayOrder: 6,
  },
  {
    id: 'medical_security',
    nameTh: 'คณะกรรมการฝ่ายพยาบาลและรักษาความปลอดภัย',
    nameEn: 'First Aid & Security Committee',
    orderNumber: '๘',
    description: 'หน้าที่จัดเตรียมเวชภัณฑ์และทำการปฐมพยาบาลให้กับลูกเสือวิสามัญที่เจ็บป่วย และรักษาความปลอดภัยตลอดระยะเวลาที่จัดกิจกรรม',
    officialRef: '',
    badgeColor: 'border-rose-500/40 bg-rose-500/10 text-rose-500',
    displayOrder: 7,
  },
  {
    id: 'project_evaluation',
    nameTh: 'คณะกรรมการประเมินผลโครงการ',
    nameEn: 'Project Evaluation Committee',
    orderNumber: '๑๐',
    description: 'หน้าที่สรุปและประเมินผลการดำเนินการของกิจกรรมเป็นเอกสารรายงาน ให้เป็นไปด้วยความเรียบร้อย',
    officialRef: '',
    badgeColor: 'border-teal-500/40 bg-teal-500/10 text-teal-500',
    displayOrder: 8,
  },
  {
    id: 'faculty',
    nameTh: 'คณาจารย์ผู้สอน',
    nameEn: 'Faculty',
    orderNumber: '',
    description: 'คณาจารย์ผู้สอนของวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
    officialRef: '',
    badgeColor: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-500',
    displayOrder: 9,
  },
];

// ข้อมูลตัวอย่าง (DEMO) สำหรับสาธิตการทำงานของหน้าทำเนียบบุคลากรเท่านั้น
// ไม่ใช่ข้อมูลบุคลากรจริงของวิทยาลัย และไม่ถูกนำไปอ้างอิงในรายงานฉบับทางการ
// เมื่อมีข้อมูลจริง ให้เพิ่ม/แก้ไขผ่านหน้า Admin > อาจารย์และคณะกรรมการ
export const DEMO_COMMITTEE_MEMBERS: CommitteeMember[] = [
  {
    id: 'demo-teacher-01',
    name: 'ผศ.ดร.สมชาย วงศ์สว่าง',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๑',
    collegePosition: 'ผู้ช่วยศาสตราจารย์ ดร. ประจำสาขาวิชาช่างยนต์',
    department: 'สาขาวิชาช่างยนต์',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher01@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาช่างยนต์ เชี่ยวชาญด้านเครื่องยนต์ดีเซลและระบบขับเคลื่อนไฟฟ้า',
    displayOrder: 1,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-02',
    name: 'รศ.ดร.สมหญิง รักเรียน',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๒',
    collegePosition: 'รองศาสตราจารย์ ดร. ประจำสาขาวิชาช่างอิเล็กทรอนิกส์',
    department: 'สาขาวิชาช่างอิเล็กทรอนิกส์',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher02@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาช่างอิเล็กทรอนิกส์ เชี่ยวชาญด้าน IoT และระบบฝังตัว',
    displayOrder: 2,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-03',
    name: 'อ.วิชัย พิทักษ์สันต์',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๓',
    collegePosition: 'อาจารย์ประจำสาขาวิชาเทคโนโลยีธุรกิจดิจิทัล',
    department: 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher03@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาเทคโนโลยีธุรกิจดิจิทัล เชี่ยวชาญด้าน e-commerce และการตลาดดิจิทัล',
    displayOrder: 3,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-04',
    name: 'อ.พิมพ์ใจ สุขสวัสดิ์',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๔',
    collegePosition: 'อาจารย์ประจำสาขาวิชาการจัดการงานบริการสถานพยาบาล',
    department: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher04@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาการจัดการงานบริการสถานพยาบาล เชี่ยวชาญด้านระบบเวชระเบียนและโรงพยาบาลอัจฉริยะ',
    displayOrder: 4,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-05',
    name: 'ผศ.ดร.ธนวัฒน์ ใจกว้าง',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๕',
    collegePosition: 'ผู้ช่วยศาสตราจารย์ ดร. ประจำสาขาวิชาช่างยนต์',
    department: 'สาขาวิชาช่างยนต์',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher05@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาช่างยนต์ เชี่ยวชาญด้านพลังงานทดแทนและยานยนต์ไฟฟ้า',
    displayOrder: 5,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-06',
    name: 'อ.สุภาพร ดีอุดม',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๖',
    collegePosition: 'อาจารย์ประจำสาขาวิชาช่างอิเล็กทรอนิกส์',
    department: 'สาขาวิชาช่างอิเล็กทรอนิกส์',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher06@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาช่างอิเล็กทรอนิกส์ เชี่ยวชาญด้านหุ่นยนต์และ AI ประยุกต์',
    displayOrder: 6,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-07',
    name: 'อ.ดร.ประเสริฐ มั่นคง',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๗',
    collegePosition: 'อาจารย์ ดร. ประจำสาขาวิชาเทคโนโลยีธุรกิจดิจิทัล',
    department: 'สาขาวิชาเทคโนโลยีธุรกิจดิจิทัล',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher07@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาเทคโนโลยีธุรกิจดิจิทัล เชี่ยวชาญด้านความมั่นคงไซเบอร์ โครงข่าย และคลาวด์',
    displayOrder: 7,
    isActive: true,
    isDemo: true,
  },
  {
    id: 'demo-teacher-08',
    name: 'อ.นภา สดใส',
    categoryId: 'faculty',
    categoryName: 'คณาจารย์ผู้สอน',
    committeeRole: 'อาจารย์ผู้สอน',
    orderNumber: '๑.๘',
    collegePosition: 'อาจารย์ประจำสาขาวิชาการจัดการงานบริการสถานพยาบาล',
    department: 'สาขาวิชาการจัดการงานบริการสถานพยาบาล',
    avatarUrl: '',
    phone: '',
    email: 'demo.teacher08@example.com',
    duties: 'อาจารย์ประจำสาขาวิชาการจัดการงานบริการสถานพยาบาล เชี่ยวชาญด้านคุณภาพโรงพยาบาลและสุขอนามัย',
    displayOrder: 8,
    isActive: true,
    isDemo: true,
  },
];

// คณะกรรมการบริหารสถานศึกษาชุดปัจจุบัน (ข้อมูลจริงจากเอกสารข้อมูลพื้นฐาน หน้า 9)
export const OFFICIAL_BOARD_MEMBERS: CommitteeMember[] = [
  {
    id: 'board-01',
    name: 'นางสาวนันทวรรณ คุ้มบัว',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'ประธานกรรมการ',
    orderNumber: '๑',
    collegePosition: 'ผู้รับใบอนุญาตและผู้อำนวยการวิทยาลัย',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: 'วุฒิการศึกษาสูงสุด ปริญญาโท สาขาการบริหารการศึกษา • ดำรงตำแหน่งตั้งแต่ 1 พฤษภาคม 2567',
    displayOrder: 1,
    isActive: true,
  },
  {
    id: 'board-02',
    name: 'ดร. ณภาภัช ก้องสิริบวรกุล',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'กรรมการ',
    orderNumber: '๒',
    collegePosition: 'ผู้จัดการ',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: 'วุฒิการศึกษาสูงสุด ปริญญาเอก สาขาการบริหารการศึกษา • ดำรงตำแหน่งตั้งแต่ 1 พฤษภาคม 2567',
    displayOrder: 2,
    isActive: true,
  },
  {
    id: 'board-03',
    name: 'ดร. วิไลวรรณ คุ้มบัว',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'กรรมการ',
    orderNumber: '๓',
    collegePosition: 'ผู้ทรงคุณวุฒิ',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: '',
    displayOrder: 3,
    isActive: true,
  },
  {
    id: 'board-04',
    name: 'ดร. สุขสันต์ คุ้มบัว',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'กรรมการ',
    orderNumber: '๔',
    collegePosition: 'ผู้ทรงคุณวุฒิ',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: '',
    displayOrder: 4,
    isActive: true,
  },
  {
    id: 'board-05',
    name: 'นายดนัย บุญผง',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'กรรมการ',
    orderNumber: '๕',
    collegePosition: 'ผู้ทรงคุณวุฒิ',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: '',
    displayOrder: 5,
    isActive: true,
  },
  {
    id: 'board-06',
    name: 'นางสมัย สิงห์สำราญ',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'กรรมการ',
    orderNumber: '๖',
    collegePosition: 'ผู้แทนผู้ปกครอง',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: '',
    displayOrder: 6,
    isActive: true,
  },
  {
    id: 'board-07',
    name: 'นายยงยุทธ ชูยลา',
    categoryId: 'board',
    categoryName: 'คณะกรรมการบริหารสถานศึกษา',
    committeeRole: 'กรรมการและเลขานุการ',
    orderNumber: '๗',
    collegePosition: 'ผู้แทนครู',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: '',
    displayOrder: 7,
    isActive: true,
  },
];

export const DEFAULT_COMMITTEE_MEMBERS: CommitteeMember[] = [
  ...OFFICIAL_BOARD_MEMBERS,
  ...DEMO_COMMITTEE_MEMBERS,
];

const STORAGE_MEMBERS_KEY = 'pbac_committee_members_v2';
const LEGACY_STORAGE_MEMBERS_KEY = 'pbac_committee_members';
const STORAGE_CATEGORIES_KEY = 'pbac_committee_categories_v2';
const LEGACY_STORAGE_CATEGORIES_KEY = 'pbac_committee_categories';
const FACULTY_CATEGORY_MIGRATED_KEY = 'pbac_committee_faculty_category_migrated_v1';
const BOARD_CATEGORY_MIGRATED_KEY = 'pbac_committee_board_category_migrated_v1';
const OFFICIAL_BOARD_MIGRATED_KEY = 'pbac_committee_official_board_migrated_v1';
const EVENT_NAME = 'pbac-committees-updated';

export const committeeService = {
  /**
   * Get all committee categories
   */
  getCategories(): CommitteeCategory[] {
    try {
      // ล้างหมวดหมู่ชุดเดิมที่เคยอ้างอิงคำสั่งวิทยาลัย (ข้อมูลตัวอย่าง)
      localStorage.removeItem(LEGACY_STORAGE_CATEGORIES_KEY);

      const stored = localStorage.getItem(STORAGE_CATEGORIES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (!localStorage.getItem(BOARD_CATEGORY_MIGRATED_KEY)) {
            const board = DEFAULT_COMMITTEE_CATEGORIES.find(c => c.id === 'board');
            if (board && !parsed.some((c: CommitteeCategory) => c.id === 'board')) {
              parsed.unshift(board);
              localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(parsed));
            }
            localStorage.setItem(BOARD_CATEGORY_MIGRATED_KEY, '1');
          }
          if (!localStorage.getItem(FACULTY_CATEGORY_MIGRATED_KEY)) {
            const faculty = DEFAULT_COMMITTEE_CATEGORIES.find(c => c.id === 'faculty');
            if (faculty && !parsed.some((c: CommitteeCategory) => c.id === 'faculty')) {
              parsed.push(faculty);
              localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(parsed));
            }
            localStorage.setItem(FACULTY_CATEGORY_MIGRATED_KEY, '1');
          }
          return parsed;
        }
      }
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(DEFAULT_COMMITTEE_CATEGORIES));
      localStorage.setItem(FACULTY_CATEGORY_MIGRATED_KEY, '1');
      localStorage.setItem(BOARD_CATEGORY_MIGRATED_KEY, '1');
      return DEFAULT_COMMITTEE_CATEGORIES;
    } catch (err) {
      console.error('Error loading committee categories:', err);
      return DEFAULT_COMMITTEE_CATEGORIES;
    }
  },

  /**
   * Save (add/update) a committee category
   */
  saveCategory(category: Partial<CommitteeCategory>): { success: boolean; id: string; error?: string } {
    try {
      const categories = this.getCategories();
      let targetId = category.id;

      if (targetId) {
        const idx = categories.findIndex(c => c.id === targetId);
        if (idx >= 0) {
          categories[idx] = { ...categories[idx], ...category } as CommitteeCategory;
        } else {
          categories.push({
            id: targetId,
            nameTh: category.nameTh || 'หมวดหมู่คณะกรรมการใหม่',
            nameEn: category.nameEn || '',
            orderNumber: category.orderNumber || String(categories.length + 1),
            description: category.description || '',
            officialRef: category.officialRef || 'คำสั่งวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
            badgeColor: category.badgeColor || 'border-primary/40 bg-primary/10 text-primary',
            displayOrder: category.displayOrder ?? categories.length + 1,
          });
        }
      } else {
        targetId = `cat_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        categories.push({
          id: targetId,
          nameTh: category.nameTh || 'หมวดหมู่ใหม่',
          nameEn: category.nameEn || '',
          orderNumber: category.orderNumber || String(categories.length + 1),
          description: category.description || '',
          officialRef: category.officialRef || 'คำสั่งวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
          badgeColor: category.badgeColor || 'border-primary/40 bg-primary/10 text-primary',
          displayOrder: category.displayOrder ?? categories.length + 1,
        });
      }

      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
      window.dispatchEvent(new Event(EVENT_NAME));
      return { success: true, id: targetId };
    } catch (err: any) {
      console.error('Error saving category:', err);
      return { success: false, id: '', error: err.message || 'บันทึกไม่สำเร็จ' };
    }
  },

  /**
   * Delete a committee category
   */
  deleteCategory(id: string): { success: boolean; error?: string } {
    try {
      const categories = this.getCategories().filter(c => c.id !== id);
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
      window.dispatchEvent(new Event(EVENT_NAME));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Get all committee members
   */
  getMembers(): CommitteeMember[] {
    try {
      // ล้างรายชื่อชุดเดิมที่เคย seed ไว้ใน localStorage (ข้อมูลตัวอย่าง/ยังไม่ยืนยัน)
      localStorage.removeItem(LEGACY_STORAGE_MEMBERS_KEY);

      const stored = localStorage.getItem(STORAGE_MEMBERS_KEY);
      if (stored !== null) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          let migrated = parsed as CommitteeMember[];
          if (!localStorage.getItem(OFFICIAL_BOARD_MIGRATED_KEY)) {
            const existingIds = new Set(migrated.map(m => m.id));
            const existingNames = new Set(migrated.map(m => m.name));
            const missingBoard = OFFICIAL_BOARD_MEMBERS.filter(
              m => !existingIds.has(m.id) && !existingNames.has(m.name)
            );
            if (missingBoard.length > 0) {
              migrated = [...missingBoard, ...migrated];
              localStorage.setItem(STORAGE_MEMBERS_KEY, JSON.stringify(migrated));
            }
            localStorage.setItem(OFFICIAL_BOARD_MIGRATED_KEY, '1');
          }
          return migrated.map((m: CommitteeMember) => {
            if (m.avatarUrl && m.avatarUrl.includes('unsplash.com')) {
              return { ...m, avatarUrl: undefined };
            }
            return m;
          });
        }
      }
      // ยังไม่เคยบันทึกข้อมูลในเบราว์เซอร์นี้ → แสดงคณะกรรมการบริหารสถานศึกษา (ข้อมูลจริง) และข้อมูลตัวอย่าง (DEMO)
      localStorage.setItem(OFFICIAL_BOARD_MIGRATED_KEY, '1');
      return DEFAULT_COMMITTEE_MEMBERS.map(m => ({ ...m }));
    } catch (err) {
      console.error('Error loading committee members:', err);
      return [];
    }
  },

  /**
   * Save (add/update) a committee member
   */
  saveMember(memberData: Partial<CommitteeMember>): { success: boolean; id: string; error?: string } {
    try {
      const members = this.getMembers();
      const categories = this.getCategories();
      let targetId = memberData.id;

      const cat = categories.find(c => c.id === memberData.categoryId) || categories[0];
      const categoryName = memberData.categoryName || cat?.nameTh || 'คณะกรรมการอำนวยการ';

      if (targetId) {
        const idx = members.findIndex(m => m.id === targetId);
        if (idx >= 0) {
          members[idx] = {
            ...members[idx],
            ...memberData,
            categoryName,
            updated_at: new Date().toISOString(),
          } as CommitteeMember;
        } else {
          members.unshift({
            ...memberData,
            id: targetId,
            categoryName,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as CommitteeMember);
        }
      } else {
        targetId = `com_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        members.unshift({
          id: targetId,
          name: memberData.name || 'กรรมการใหม่',
          categoryId: memberData.categoryId || 'directing',
          categoryName,
          committeeRole: memberData.committeeRole || 'กรรมการ',
          orderNumber: memberData.orderNumber || '',
          collegePosition: memberData.collegePosition || '',
          department: memberData.department || '',
          avatarUrl: memberData.avatarUrl || '',
          phone: memberData.phone || '',
          email: memberData.email || '',
          duties: memberData.duties || '',
          displayOrder: memberData.displayOrder ?? members.length + 1,
          isActive: memberData.isActive ?? true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }

      localStorage.setItem(STORAGE_MEMBERS_KEY, JSON.stringify(members));
      window.dispatchEvent(new Event(EVENT_NAME));
      return { success: true, id: targetId };
    } catch (err: any) {
      console.error('Error saving member:', err);
      return { success: false, id: '', error: err.message || 'บันทึกไม่สำเร็จ' };
    }
  },

  /**
   * Delete a committee member
   */
  deleteMember(id: string): { success: boolean; error?: string } {
    try {
      const members = this.getMembers().filter(m => m.id !== id);
      localStorage.setItem(STORAGE_MEMBERS_KEY, JSON.stringify(members));
      window.dispatchEvent(new Event(EVENT_NAME));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Toggle member active status
   */
  toggleMemberActive(id: string): boolean {
    const members = this.getMembers();
    const m = members.find(item => item.id === id);
    if (!m) return false;
    m.isActive = !m.isActive;
    m.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_MEMBERS_KEY, JSON.stringify(members));
    window.dispatchEvent(new Event(EVENT_NAME));
    return m.isActive;
  },

  /**
   * ล้างรายชื่อที่แก้ไขไว้ และคืนค่าหมวดหมู่/ข้อมูลเริ่มต้น (คณะกรรมการบริหารสถานศึกษา + ข้อมูลตัวอย่าง DEMO)
   */
  resetToOfficialDecree(): { categories: CommitteeCategory[]; members: CommitteeMember[] } {
    localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(DEFAULT_COMMITTEE_CATEGORIES));
    localStorage.setItem(FACULTY_CATEGORY_MIGRATED_KEY, '1');
    localStorage.setItem(BOARD_CATEGORY_MIGRATED_KEY, '1');
    localStorage.setItem(OFFICIAL_BOARD_MIGRATED_KEY, '1');
    localStorage.removeItem(LEGACY_STORAGE_CATEGORIES_KEY);
    localStorage.removeItem(STORAGE_MEMBERS_KEY);
    localStorage.removeItem(LEGACY_STORAGE_MEMBERS_KEY);
    window.dispatchEvent(new Event(EVENT_NAME));
    return {
      categories: DEFAULT_COMMITTEE_CATEGORIES,
      members: DEFAULT_COMMITTEE_MEMBERS.map(m => ({ ...m }))
    };
  },

  /**
   * Upload avatar image to Supabase Storage bucket 'applications' under 'committees/...'
   */
  async uploadAvatar(file: File): Promise<string> {
    const optimized = await optimizeImageForUpload(file, 'committeeAvatar');
    const filePath = `committees/avatar_${Date.now()}_${Math.random().toString(36).substring(7)}.${optimized.extension}`;

    const { error: uploadError } = await supabase.storage
      .from('applications')
      .upload(filePath, optimized.file, {
        cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
        contentType: optimized.mimeType || undefined,
        upsert: false,
      });

    if (uploadError) {
      // Fallback to base64 data url if upload fails
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => resolve('');
        reader.readAsDataURL(optimized.file);
      });
    }

    const { data } = supabase.storage
      .from('applications')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }
};
