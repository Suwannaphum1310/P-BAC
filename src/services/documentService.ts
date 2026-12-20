import { supabase } from '@/integrations/supabase/client';
import { PUBLIC_MEDIA_CACHE_CONTROL } from '@/utils/mediaUtils';

export type DocumentCategory = 
  | 'forms' 
  | 'handbook' 
  | 'calendar' 
  | 'curriculum' 
  | 'teaching' 
  | 'internship' 
  | 'specialized';

export interface DocumentItem {
  id: string;
  titleTh: string;
  titleEn: string;
  category: DocumentCategory;
  format: string; // e.g. 'PDF & Word (A4)', 'Excel (.xlsx)', 'PowerPoint (.pptx)', 'ZIP'
  size: string; // e.g. '1.2 MB'
  updatedDate: string; // e.g. '5 พ.ย. 2569'
  descTh: string;
  descEn: string;
  contentTh?: string[];
  fileUrl?: string; // Supabase public storage URL or external download URL
  fileName?: string; // original uploaded file name
  fileType?: string; // mime type or file extension
  isPublished: boolean;
  uploadedBy?: string;
  downloadCount?: number;
  isCustom?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DownloadLogEntry {
  id: string;
  documentId: string;
  documentTitle: string;
  format: string;
  downloadType: 'file' | 'word' | 'pdf_print' | 'txt';
  timestamp: string;
  dateDisplay: string;
}

export const CATEGORY_DEFINITIONS: { id: DocumentCategory | 'all'; labelTh: string; labelEn: string; icon: string }[] = [
  { id: 'all', labelTh: 'ทั้งหมด', labelEn: 'All Documents', icon: 'fa-solid fa-folder-open' },
  { id: 'forms', labelTh: 'แบบฟอร์ม / ใบสมัคร', labelEn: 'Forms & Admissions', icon: 'fa-solid fa-file-signature' },
  { id: 'handbook', labelTh: 'คู่มือนักศึกษา / ระเบียบ', labelEn: 'Handbook & Rules', icon: 'fa-solid fa-book-bookmark' },
  { id: 'calendar', labelTh: 'ปฏิทินการศึกษา', labelEn: 'Academic Calendar', icon: 'fa-solid fa-calendar-days' },
  { id: 'curriculum', labelTh: 'หลักสูตร / แนะนำสาขา', labelEn: 'Curriculum Guides', icon: 'fa-solid fa-graduation-cap' },
  { id: 'teaching', labelTh: 'เอกสารการสอน / แผนการเรียน', labelEn: 'Teaching & Syllabi', icon: 'fa-solid fa-chalkboard-user' },
  { id: 'internship', labelTh: 'ฝึกงาน / สหกิจศึกษา', labelEn: 'Internship & Dual System', icon: 'fa-solid fa-briefcase' },
  { id: 'specialized', labelTh: 'เอกสารเฉพาะทางวิทยาลัย', labelEn: 'Specialized PBAC Files', icon: 'fa-solid fa-certificate' },
];

export const DEFAULT_COLLEGE_DOCUMENTS: DocumentItem[] = [
  {
    id: 'admission-form',
    titleTh: 'แบบฟอร์มใบสมัครเรียน ปวช. และ ปวส. (สำหรับพิมพ์ยื่นด้วยตนเอง)',
    titleEn: 'Admissions & Enrollment Form (Vocational Cert. & High Diploma)',
    category: 'forms',
    format: 'PDF & Word (A4)',
    size: '1.2 MB',
    updatedDate: '24 ต.ค. 2569',
    descTh: 'แบบฟอร์มสำหรับผู้ที่ต้องการกรอกข้อมูลด้วยลายมือและนำมายื่นสมัครด้วยตนเองที่ห้องธุรการ-รับสมัคร วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต มีช่องกรอกข้อมูลตรงกับระบบออนไลน์ครบทุกฟิลด์',
    descEn: 'Official printed application form matching the exact online enrollment system for walk-in admissions at P-BAC.',
    isPublished: true,
    downloadCount: 0,
    isCustom: false,
    contentTh: [
      'ส่วนที่ 1: เลือกระดับการศึกษา (ปวช. 1-3, ปวส. 1-2) และ 4 สาขาวิชา (ช่างยนต์, ช่างอิเล็กทรอนิกส์, เทคโนโลยีธุรกิจดิจิทัล, การจัดการงานบริการสถานพยาบาล)',
      'ส่วนที่ 2: ประวัติส่วนตัวผู้สมัคร (เลขบัตรประชาชน 13 หลัก, วันเกิด, สัญชาติ, ศาสนา, ที่อยู่, เบอร์โทร, Line, Facebook, โรคประจำตัว, ประวัติการแพ้ยา)',
      'ส่วนที่ 3: ข้อมูลการศึกษาเดิม (โรงเรียนเดิม, วุฒิการศึกษา ม.3/ม.6/ปวช., เกรดเฉลี่ยสะสม GPAX)',
      'ส่วนที่ 4: ข้อมูลบิดา มารดา และผู้ปกครอง อาชีพ พร้อมเบอร์โทรศัพท์ติดต่อฉุกเฉิน',
      'ส่วนที่ 5: ความประสงค์ขอกู้ยืมกองทุน กยศ./กรอ. และรายการตรวจรับเอกสารหลักฐาน',
      'ส่วนที่ 6: ลายมือชื่อผู้สมัครรับรองข้อมูล และช่องบันทึกผลการตรวจสอบของเจ้าหน้าที่รับสมัคร'
    ]
  },
  {
    id: 'student-handbook-2026',
    titleTh: 'คู่มือนักศึกษาใหม่ ประจำปีการศึกษา 2569 (ฉบับสมบูรณ์)',
    titleEn: 'New Student Handbook Academic Year 2026 (Full Edition)',
    category: 'handbook',
    format: 'PDF & Word (A4)',
    size: '4.8 MB',
    updatedDate: '1 พ.ย. 2569',
    descTh: 'รวบรวมระเบียบวินัยนักศึกษา การแต่งกาย ข้อบังคับวิทยาลัย เกณฑ์การวัดและประเมินผลการเรียน สิทธิประโยชน์ และคู่มือการใช้ชีวิตในวิทยาลัย',
    descEn: 'Comprehensive guide covering student conduct, dress codes, academic policies, evaluation standards, student benefits, and campus life.',
    isPublished: true,
    downloadCount: 0,
    isCustom: false,
    contentTh: [
      'บทที่ 1: ประวัติความเป็นมา ปรัชญา วิสัยทัศน์ และอัตลักษณ์วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
      'บทที่ 2: ระเบียบการแต่งกาย เครื่องแบบนักเรียน ปวช. และนักศึกษา ปวส. แต่ละสาขาวิชา',
      'บทที่ 3: ข้อบังคับและระเบียบวินัยนักศึกษา เกณฑ์การตัดคะแนนความประพฤติ และการพิจารณาโทษ',
      'บทที่ 4: ระเบียบงานทะเบียนและวิชาการ เกณฑ์เวลาเรียน (80%) การวัดผลการเรียน (เกรด 0 - 4)',
      'บทที่ 5: สวัสดิการนักศึกษา กองทุน กยศ./กรอ. ประกันอุบัติเหตุ และการใช้บริการห้องพยาบาล',
      'บทที่ 6: เบอร์โทรศัพท์และช่องทางติดต่ออาจารย์ที่ปรึกษาและฝ่ายงานต่างๆ'
    ]
  },
  {
    id: 'academic-calendar-doc',
    titleTh: 'ปฏิทินการศึกษาฉบับทางการ ประจำปีการศึกษา 2569',
    titleEn: 'Official Academic Calendar Document 2026',
    category: 'calendar',
    format: 'PDF & Word (A4)',
    size: '850 KB',
    updatedDate: '3 พ.ย. 2569',
    descTh: 'เอกสารตารางกำหนดการวันเปิด-ปิดภาคเรียน กำหนดการลงทะเบียนเรียน กำหนดการสอบกลางภาคและปลายภาคทั้ง 2 ภาคเรียน ตลอดปีการศึกษา 2569',
    descEn: 'Official schedule sheet showing semester terms, registration windows, midterm and final examinations for both semesters.',
    isPublished: true,
    downloadCount: 0,
    isCustom: false,
    contentTh: [
      'ภาคเรียนที่ 1/2569: เปิดภาคเรียน 18 พ.ค. 2569 • สอบปลายภาค 15 - 20 ก.ย. 2569',
      'ภาคเรียนที่ 2/2569: เปิดภาคเรียน 3 พ.ย. 2569 • สอบปลายภาค 22 - 27 ก.พ. 2570',
      'กำหนดการวันหยุดนักขัตฤกษ์และวันหยุดตามประเพณีของวิทยาลัยตลอดปีการศึกษา',
      'กำหนดการพิธีไหว้ครู สัปดาห์กีฬาพิกุลเกมส์ และพิธีมอบประกาศนียบัตรผู้สำเร็จการศึกษา'
    ]
  },
  {
    id: 'curriculum-guide',
    titleTh: 'เอกสารแนะแนวหลักสูตรและโครงสร้างสาขาวิชา P-BAC',
    titleEn: 'P-BAC Vocational Program Curriculum Guide Book',
    category: 'curriculum',
    format: 'PDF & Word (A4)',
    size: '6.5 MB',
    updatedDate: '20 ต.ค. 2569',
    descTh: 'แผ่นพับและเล่มโครงสร้างวิชา รายวิชาที่ต้องเรียนในแต่ละภาคการศึกษา จำนวนหน่วยกิต และโอกาสทางอาชีพของทั้ง 4 สาขาวิชา',
    descEn: 'Curriculum structure brochure detailing course credits per semester and career opportunities across all 4 departments.',
    isPublished: true,
    downloadCount: 0,
    isCustom: false,
    contentTh: [
      'โครงสร้างหลักสูตรสาขาวิชาช่างยนต์ (ระดับ ปวช. และ ปวส. ยานยนต์ไฟฟ้า EV)',
      'โครงสร้างหลักสูตรสาขาวิชาช่างอิเล็กทรอนิกส์ (ระดับ ปวช. และ ปวส. IoT & สมาร์ตโฮม)',
      'โครงสร้างหลักสูตรสาขาวิชาเทคโนโลยีธุรกิจดิจิทัล (ระดับ ปวช. และ ปวส. E-Commerce & Media)',
      'โครงสร้างหลักสูตรสาขาวิชาการจัดการงานบริการสถานพยาบาล (ระดับ ปวช. และ ปวส. เวชระเบียนและการบริบาล)'
    ]
  },
  {
    id: 'student-request-form',
    titleTh: 'แบบฟอร์มคำร้องทั่วไปสำหรับนักศึกษา (ค.ร. 01)',
    titleEn: 'General Student Petition Form (P-BAC 01)',
    category: 'forms',
    format: 'PDF & Word (A4)',
    size: '620 KB',
    updatedDate: '15 ต.ค. 2569',
    descTh: 'แบบฟอร์มสำหรับยื่นคำร้องขอใบรับรองสภาพการเป็นนักศึกษา ขอใบแสดงผลการเรียน (Transcript) ขอหนังสือรับรองความประพฤติ หรือขอลาพักการเรียน',
    descEn: 'Official petition form for certificate of student status, official grade transcripts, or academic leave.',
    isPublished: true,
    downloadCount: 0,
    isCustom: false,
    contentTh: [
      'คำร้องขอใบรับรองสภาพนักเรียน / นักศึกษา',
      'คำร้องขอหนังสือรับรองความประพฤติเพื่อสมัครงานหรือศึกษาต่อ',
      'คำร้องขอใบแสดงผลการเรียน (Transcript / รบ.)',
      'คำร้องขอลาพักการเรียน หรือขอแก้ไขข้อมูลประวัตินักศึกษา',
      'ส่วนความเห็นและการลงนามอนุมัติของอาจารย์ที่ปรึกษาและผู้อำนวยการวิทยาลัย'
    ]
  },
  {
    id: 'student-uniform-guide',
    titleTh: 'ระเบียบการแต่งกายและเครื่องแบบนักเรียน-นักศึกษา P-BAC',
    titleEn: 'P-BAC Student Uniform & Grooming Standard Guide',
    category: 'handbook',
    format: 'PDF & Word (A4)',
    size: '2.4 MB',
    updatedDate: '12 ต.ค. 2569',
    descTh: 'ข้อกำหนดและตัวอย่างการแต่งกายที่ถูกต้องตามระเบียบ ทั้งชุดพิธีการ ชุดปกติ ชุดช็อปปฏิบัติการ และชุดพละของวิทยาลัย',
    descEn: 'Visual guide illustrating approved uniforms, ceremonial dress, workshop jackets, and physical education attire.',
    isPublished: true,
    downloadCount: 0,
    isCustom: false,
    contentTh: [
      'ข้อกำหนดเครื่องแบบนักเรียน ปวช. ชาย และ หญิง (เชิ้ตขาว, กางเกง/กระโปรงสีกรมท่า)',
      'ข้อกำหนดเครื่องแบบนักศึกษา ปวส. ชาย และ หญิง (เชิ้ตขาวเนกไท, สแล็กดำ)',
      'ข้อกำหนดชุดช็อปปฏิบัติการช่างยนต์ และ อิเล็กทรอนิกส์ พร้อมรองเท้าเซฟตี้หัวเหล็ก',
      'ข้อกำหนดชุดกาวน์ปฏิบัติการสาขาการจัดการงานบริการสถานพยาบาล',
      'ข้อกำหนดทรงผม รองเท้า และเข็มวิทยาลัย'
    ]
  }
];

const DOCUMENTS_TABLE = 'documents';
const DOWNLOADS_TABLE = 'document_downloads';
const STORAGE_KEY = 'pbac_college_documents';
const LOGS_STORAGE_KEY = 'pbac_document_download_logs';
const EVENT_NAME = 'pbac-documents-updated';

type DocumentRow = {
  id: string;
  title_th: string;
  title_en: string;
  category: string;
  format: string;
  size: string;
  updated_date: string;
  desc_th: string;
  desc_en: string;
  content_th: string[] | null;
  file_url: string | null;
  file_name: string | null;
  file_type: string | null;
  is_published: boolean;
  uploaded_by: string | null;
  download_count: number;
  is_custom: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type DownloadRow = {
  id: string;
  document_id: string;
  document_title: string;
  format: string;
  download_type: DownloadLogEntry['downloadType'];
  created_at: string;
};

const isMissingTableError = (error: { code?: string; message?: string } | null): boolean => {
  if (!error) return false;
  const message = error.message || '';
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    /(documents|document_downloads).*(does not exist|schema cache)/i.test(message)
  );
};

const readLocalDocuments = (): DocumentItem[] | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as DocumentItem[]) : null;
  } catch {
    return null;
  }
};

const cacheDocuments = (documents: DocumentItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(EVENT_NAME));
};

const mapRowToDocument = (row: DocumentRow): DocumentItem => ({
  id: row.id,
  titleTh: row.title_th,
  titleEn: row.title_en || '',
  category: row.category as DocumentCategory,
  format: row.format || '',
  size: row.size || '',
  updatedDate: row.updated_date || '',
  descTh: row.desc_th || '',
  descEn: row.desc_en || '',
  contentTh: Array.isArray(row.content_th) ? row.content_th : [],
  fileUrl: row.file_url || '',
  fileName: row.file_name || '',
  fileType: row.file_type || '',
  isPublished: Boolean(row.is_published),
  uploadedBy: row.uploaded_by || '',
  downloadCount: Number(row.download_count || 0),
  isCustom: Boolean(row.is_custom),
  created_at: row.created_at,
  updated_at: row.updated_at,
});

const mapDocumentToRow = (doc: DocumentItem): DocumentRow => ({
  id: doc.id,
  title_th: doc.titleTh,
  title_en: doc.titleEn || '',
  category: doc.category,
  format: doc.format || '',
  size: doc.size || '',
  updated_date: doc.updatedDate || '',
  desc_th: doc.descTh || '',
  desc_en: doc.descEn || '',
  content_th: doc.contentTh || [],
  file_url: doc.fileUrl || null,
  file_name: doc.fileName || null,
  file_type: doc.fileType || null,
  is_published: doc.isPublished !== false,
  uploaded_by: doc.uploadedBy || null,
  download_count: Number(doc.downloadCount || 0),
  is_custom: doc.isCustom !== false,
  display_order: 0,
  created_at: doc.created_at || new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

const mapDownloadRow = (row: DownloadRow): DownloadLogEntry => ({
  id: row.id,
  documentId: row.document_id,
  documentTitle: row.document_title,
  format: row.format,
  downloadType: row.download_type || 'file',
  timestamp: row.created_at,
  dateDisplay: new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(row.created_at)),
});

/**
 * Format bytes into human readable string (KB, MB, GB)
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

/**
 * Detect file format label from filename and mime type
 */
export const detectDocumentFormat = (fileName: string, _mimeType?: string): string => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'pdf': return 'PDF (A4)';
    case 'doc':
    case 'docx': return 'Word (.docx)';
    case 'xls':
    case 'xlsx':
    case 'csv': return 'Excel (.xlsx)';
    case 'ppt':
    case 'pptx': return 'PowerPoint (.pptx)';
    case 'zip':
    case 'rar':
    case '7z': return 'ไฟล์บีบอัด (.zip)';
    case 'txt': return 'ข้อความ (.txt)';
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'webp': return `รูปภาพ (.${ext})`;
    case 'dwg':
    case 'dxf': return 'CAD Drawing (.dwg)';
    default: return ext ? `${ext.toUpperCase()} File` : 'เอกสารทางการ';
  }
};

/**
 * Get color styling based on document format
 */
export const getFormatColor = (format: string) => {
  const f = format.toLowerCase();
  if (f.includes('pdf')) return { bg: 'bg-red-100 dark:bg-red-950/60', text: 'text-red-700 dark:text-red-400', border: 'border-red-200 dark:border-red-900/40', icon: 'fa-solid fa-file-pdf' };
  if (f.includes('word') || f.includes('doc')) return { bg: 'bg-blue-100 dark:bg-blue-950/60', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-900/40', icon: 'fa-solid fa-file-word' };
  if (f.includes('excel') || f.includes('xls') || f.includes('csv')) return { bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-900/40', icon: 'fa-solid fa-file-excel' };
  if (f.includes('powerpoint') || f.includes('ppt')) return { bg: 'bg-orange-100 dark:bg-orange-950/60', text: 'text-orange-700 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-900/40', icon: 'fa-solid fa-file-powerpoint' };
  if (f.includes('zip') || f.includes('rar') || f.includes('บีบอัด')) return { bg: 'bg-purple-100 dark:bg-purple-950/60', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-900/40', icon: 'fa-solid fa-file-zipper' };
  if (f.includes('รูปภาพ') || f.includes('png') || f.includes('jpg')) return { bg: 'bg-pink-100 dark:bg-pink-950/60', text: 'text-pink-700 dark:text-pink-400', border: 'border-pink-200 dark:border-pink-900/40', icon: 'fa-solid fa-file-image' };
  return { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300', border: 'border-slate-200 dark:border-slate-700', icon: 'fa-solid fa-file-lines' };
};

export const documentService = {
  /**
   * Synchronous cache read for first paint. Use loadDocuments() to refresh from Supabase.
   */
  getDocuments(): DocumentItem[] {
    return readLocalDocuments() || DEFAULT_COLLEGE_DOCUMENTS;
  },

  /**
   * Load documents from the central Supabase table and cache them locally.
   */
  async loadDocuments(includeUnpublished = false): Promise<DocumentItem[]> {
    try {
      let query = supabase
        .from(DOCUMENTS_TABLE)
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (!includeUnpublished) {
        query = query.eq('is_published', true);
      }

      const { data, error } = await query;
      if (error) {
        if (isMissingTableError(error)) return this.getDocuments();
        throw error;
      }

      if (!data || data.length === 0) {
        return this.getDocuments();
      }

      const documents = (data as DocumentRow[]).map(mapRowToDocument);
      cacheDocuments(documents);
      return documents;
    } catch (error) {
      if (isMissingTableError(error as { code?: string; message?: string })) {
        return this.getDocuments();
      }
      throw error;
    }
  },

  /**
   * Get cached download logs for first paint.
   */
  getDownloadLogs(): DownloadLogEntry[] {
    try {
      const stored = localStorage.getItem(LOGS_STORAGE_KEY);
      return stored ? (JSON.parse(stored) as DownloadLogEntry[]) : [];
    } catch {
      return [];
    }
  },

  /**
   * Load download logs from Supabase.
   */
  async loadDownloadLogs(): Promise<DownloadLogEntry[]> {
    const { data, error } = await supabase
      .from(DOWNLOADS_TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) {
      if (isMissingTableError(error)) return this.getDownloadLogs();
      throw error;
    }

    const logs = (data as DownloadRow[]).map(mapDownloadRow);
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    } catch {
      // Ignore storage errors
    }
    return logs;
  },

  /**
   * Reset all real download counters and logs.
   */
  async clearDownloadLogs(): Promise<void> {
    const { error: logError } = await supabase
      .from(DOWNLOADS_TABLE)
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    if (logError && !isMissingTableError(logError)) throw logError;

    const { error: docError } = await supabase
      .from(DOCUMENTS_TABLE)
      .update({ download_count: 0, updated_at: new Date().toISOString() })
      .neq('id', '');

    if (docError && !isMissingTableError(docError)) throw docError;

    localStorage.removeItem(LOGS_STORAGE_KEY);
    const list = this.getDocuments().map(d => ({ ...d, downloadCount: 0 }));
    cacheDocuments(list);
  },

  /**
   * Increment download counter and record an audit log in Supabase.
   */
  incrementDownloadCount(id: string, downloadType: 'file' | 'word' | 'pdf_print' | 'txt' = 'file') {
    try {
      const list = this.getDocuments();
      const doc = list.find(d => d.id === id);
      if (doc) {
        doc.downloadCount = (doc.downloadCount || 0) + 1;
        doc.updated_at = new Date().toISOString();
        cacheDocuments(list);

        const now = new Date();
        const thaiDate = new Intl.DateTimeFormat('th-TH', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }).format(now);

        const newLog: DownloadLogEntry = {
          id: `log_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          documentId: doc.id,
          documentTitle: doc.titleTh,
          format: doc.format,
          downloadType,
          timestamp: now.toISOString(),
          dateDisplay: `${thaiDate} น.`
        };

        const logs = this.getDownloadLogs();
        logs.unshift(newLog);
        if (logs.length > 300) logs.pop();
        try {
          localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
        } catch {
          // Ignore storage errors
        }

        void supabase
          .rpc('register_document_download', {
            _document_id: id,
            _download_type: downloadType,
            _document_title: doc.titleTh,
            _document_format: doc.format,
          })
          .then(({ error }) => {
            if (error && !isMissingTableError(error)) {
              console.warn('Could not persist document download:', error.message);
            }
          });
      }
    } catch (err) {
      console.error('Failed to increment download count:', err);
    }
  },

  /**
   * Save (create or update) a document in Supabase.
   */
  async saveDocument(docData: Partial<DocumentItem>): Promise<{ success: boolean; id: string; error?: string }> {
    try {
      const currentList = this.getDocuments();
      const existing = docData.id ? currentList.find(d => d.id === docData.id) : undefined;
      const id = docData.id || `doc_${Date.now()}_${Math.random().toString(36).substring(7)}`;

      const document: DocumentItem = {
        ...existing,
        ...docData,
        id,
        titleTh: docData.titleTh || existing?.titleTh || 'เอกสารใหม่',
        titleEn: docData.titleEn || existing?.titleEn || '',
        category: docData.category || existing?.category || 'specialized',
        format: docData.format || existing?.format || 'PDF (A4)',
        size: docData.size || existing?.size || '',
        updatedDate: docData.updatedDate || new Intl.DateTimeFormat('th-TH', {
          day: 'numeric', month: 'short', year: 'numeric'
        }).format(new Date()),
        descTh: docData.descTh || existing?.descTh || '',
        descEn: docData.descEn || existing?.descEn || '',
        contentTh: docData.contentTh || existing?.contentTh || [],
        isPublished: docData.isPublished ?? existing?.isPublished ?? true,
        downloadCount: docData.downloadCount ?? existing?.downloadCount ?? 0,
        uploadedBy: docData.uploadedBy || existing?.uploadedBy || '',
        isCustom: docData.isCustom ?? existing?.isCustom ?? true,
      };

      const { error } = await supabase
        .from(DOCUMENTS_TABLE)
        .upsert(mapDocumentToRow(document), { onConflict: 'id' });

      if (error) throw error;

      const next = existing
        ? currentList.map(d => (d.id === id ? document : d))
        : [document, ...currentList];
      cacheDocuments(next);
      return { success: true, id };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'บันทึกเอกสารไม่สำเร็จ';
      console.error('Error saving document:', error);
      return { success: false, id: '', error: message };
    }
  },

  /**
   * Delete a document by ID.
   */
  async deleteDocument(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.from(DOCUMENTS_TABLE).delete().eq('id', id);
      if (error) throw error;

      const filtered = this.getDocuments().filter(d => d.id !== id);
      cacheDocuments(filtered);
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ลบเอกสารไม่สำเร็จ';
      console.error('Error deleting document:', error);
      return { success: false, error: message };
    }
  },

  /**
   * Toggle publish status.
   */
  async togglePublish(id: string): Promise<{ success: boolean; isPublished: boolean; error?: string }> {
    const list = this.getDocuments();
    const doc = list.find(d => d.id === id);
    if (!doc) return { success: false, isPublished: false, error: 'ไม่พบเอกสาร' };

    const nextPublished = !doc.isPublished;
    try {
      const { error } = await supabase
        .from(DOCUMENTS_TABLE)
        .update({ is_published: nextPublished, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      doc.isPublished = nextPublished;
      cacheDocuments(list);
      return { success: true, isPublished: nextPublished };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'เปลี่ยนสถานะเผยแพร่ไม่สำเร็จ';
      return { success: false, isPublished: doc.isPublished, error: message };
    }
  },

  /**
   * Reset documents to college defaults in Supabase.
   */
  async resetToDefaults(): Promise<DocumentItem[]> {
    const rows = DEFAULT_COLLEGE_DOCUMENTS.map((doc, index) => ({
      ...mapDocumentToRow(doc),
      display_order: index,
    }));

    const { error } = await supabase
      .from(DOCUMENTS_TABLE)
      .upsert(rows, { onConflict: 'id' });

    if (error) throw error;

    cacheDocuments(DEFAULT_COLLEGE_DOCUMENTS);
    return DEFAULT_COLLEGE_DOCUMENTS;
  },

  /**
   * Upload a physical file to the public applications/documents folder.
   */
  async uploadFile(file: File): Promise<{
    publicUrl: string;
    fileName: string;
    sizeFormatted: string;
    formatDetected: string;
    fileType: string;
  }> {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `documents/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${cleanName}`;

    const { error: uploadError } = await supabase.storage
      .from('applications')
      .upload(storagePath, file, {
        cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
        upsert: false,
        contentType: file.type || undefined
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from('applications')
      .getPublicUrl(storagePath);

    return {
      publicUrl: data.publicUrl,
      fileName: file.name,
      sizeFormatted: formatFileSize(file.size),
      formatDetected: detectDocumentFormat(file.name, file.type),
      fileType: file.type || file.name.split('.').pop() || 'unknown',
    };
  }
};
