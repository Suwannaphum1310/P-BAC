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
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_COMMITTEE_CATEGORIES: CommitteeCategory[] = [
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
];

// รายชื่อคณะกรรมการ/ผู้บริหารถูกลบออกจากโค้ดตามนโยบายเว้นข้อมูลบุคลากรไว้ก่อน
// เมื่อมีข้อมูลจริง ให้เพิ่มผ่านหน้า Admin > คณะกรรมการ/คณาจารย์
export const DEFAULT_COMMITTEE_MEMBERS: CommitteeMember[] = [];

const STORAGE_MEMBERS_KEY = 'pbac_committee_members_v2';
const LEGACY_STORAGE_MEMBERS_KEY = 'pbac_committee_members';
const STORAGE_CATEGORIES_KEY = 'pbac_committee_categories_v2';
const LEGACY_STORAGE_CATEGORIES_KEY = 'pbac_committee_categories';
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
          return parsed;
        }
      }
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(DEFAULT_COMMITTEE_CATEGORIES));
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
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.map((m: CommitteeMember) => {
            if (m.avatarUrl && m.avatarUrl.includes('unsplash.com')) {
              return { ...m, avatarUrl: undefined };
            }
            return m;
          });
        }
      }
      return [];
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
   * ล้างข้อมูลคณะกรรมการทั้งหมด และคืนค่าหมวดหมู่เริ่มต้น
   * (รายชื่อบุคลากรว่างไว้จนกว่าจะมีข้อมูลจริง)
   */
  resetToOfficialDecree(): { categories: CommitteeCategory[]; members: CommitteeMember[] } {
    localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(DEFAULT_COMMITTEE_CATEGORIES));
    localStorage.removeItem(LEGACY_STORAGE_CATEGORIES_KEY);
    localStorage.removeItem(STORAGE_MEMBERS_KEY);
    localStorage.removeItem(LEGACY_STORAGE_MEMBERS_KEY);
    window.dispatchEvent(new Event(EVENT_NAME));
    return {
      categories: DEFAULT_COMMITTEE_CATEGORIES,
      members: []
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
