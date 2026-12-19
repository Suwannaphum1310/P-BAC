import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Table, Search, RefreshCw, Plus, Edit3, Trash2, Download,
  ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown,
  Check, AlertCircle, Copy, Terminal, HardDrive,
  Sparkles, FileText
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { IconSupabaseLogo } from '@/components/icons/PbacIcons';

export interface TableMeta {
  name: string;
  labelTh: string;
  description: string;
  primaryKey: string;
  defaultSort: string;
  columns: { col: string; type: 'string' | 'number' | 'boolean' | 'date' | 'json'; label: string; nullable?: boolean }[];
}

export const SUPABASE_TABLES: TableMeta[] = [
  {
    name: 'students',
    labelTh: 'นักศึกษา (Students)',
    description: 'ข้อมูลประวัตินักศึกษา ระดับชั้น แผนกวิชา และเกรดเฉลี่ยสะสม',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'student_id', type: 'string', label: 'รหัสนักศึกษา' },
      { col: 'first_name', type: 'string', label: 'ชื่อจริง' },
      { col: 'last_name', type: 'string', label: 'นามสกุล' },
      { col: 'education_level', type: 'string', label: 'ระดับการศึกษา (ปวช./ปวส.)' },
      { col: 'year', type: 'number', label: 'ชั้นปี' },
      { col: 'status', type: 'string', label: 'สถานะ (กำลังศึกษา/สำเร็จ)' },
      { col: 'gpa', type: 'number', label: 'เกรดเฉลี่ย GPA' },
      { col: 'phone', type: 'string', label: 'เบอร์โทรศัพท์' },
      { col: 'email', type: 'string', label: 'อีเมล' },
      { col: 'address', type: 'string', label: 'ที่อยู่' },
      { col: 'birth_date', type: 'string', label: 'วันเกิด' },
      { col: 'department_id', type: 'string', label: 'รหัสแผนกวิชา' },
      { col: 'enrollment_date', type: 'string', label: 'วันที่เข้าเรียน' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'teachers',
    labelTh: 'อาจารย์และบุคลากร (Teachers)',
    description: 'รายชื่อคณาจารย์ ตำแหน่ง ประวัติการศึกษา และสาขาวิชาที่รับผิดชอบ',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'name', type: 'string', label: 'ชื่อ-นามสกุล' },
      { col: 'position', type: 'string', label: 'ตำแหน่ง' },
      { col: 'education', type: 'string', label: 'วุฒิการศึกษา' },
      { col: 'specialization', type: 'string', label: 'ความเชี่ยวชาญ' },
      { col: 'department_id', type: 'string', label: 'รหัสแผนกวิชา' },
      { col: 'email', type: 'string', label: 'อีเมล' },
      { col: 'phone', type: 'string', label: 'เบอร์โทร' },
      { col: 'is_active', type: 'boolean', label: 'สถานะการทำงาน (Active)' },
      { col: 'display_order', type: 'number', label: 'ลำดับแสดงผล' },
      { col: 'bio', type: 'string', label: 'ประวัติสังเขป' },
      { col: 'avatar_url', type: 'string', label: 'รูปโปรไฟล์' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'subjects',
    labelTh: 'หลักสูตรและรายวิชา (Subjects)',
    description: 'รหัสวิชา ชื่อวิชา แผนกวิชาที่เปิดสอน',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'code', type: 'string', label: 'รหัสวิชา' },
      { col: 'name', type: 'string', label: 'ชื่อรายวิชา' },
      { col: 'department_id', type: 'string', label: 'รหัสแผนกวิชา' },
      { col: 'credits', type: 'number', label: 'หน่วยกิต' },
      { col: 'category', type: 'string', label: 'หมวดวิชา (basic/additional/activity)' },
      { col: 'teacher_name', type: 'string', label: 'ครูผู้สอน' },
      { col: 'year', type: 'number', label: 'ชั้นปีที่เปิดสอน' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'departments',
    labelTh: 'แผนกวิชาและสาขา (Departments)',
    description: 'รายชื่อสาขาวิชาที่วิทยาลัยเปิดสอน',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'code', type: 'string', label: 'รหัสสาขา' },
      { col: 'name', type: 'string', label: 'ชื่อสาขาวิชา' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'news',
    labelTh: 'ข่าวสารและกิจกรรม (News)',
    description: 'โพสต์ข่าวประชาสัมพันธ์ กิจกรรมวิทยาลัย และประกาศทางการ',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'title', type: 'string', label: 'หัวข้อข่าว' },
      { col: 'category', type: 'string', label: 'หมวดหมู่' },
      { col: 'is_published', type: 'boolean', label: 'เผยแพร่แล้ว' },
      { col: 'content', type: 'string', label: 'เนื้อหาข่าว' },
      { col: 'image_url', type: 'string', label: 'รูปภาพ/แกลเลอรี' },
      { col: 'author_id', type: 'string', label: 'รหัสผู้เขียน' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'hero_slides',
    labelTh: 'สไลด์หน้าแรก (Hero Slides)',
    description: 'รูปภาพ วิดิโอ และข้อความสำหรับภาพสลับหน้าแรก',
    primaryKey: 'id',
    defaultSort: 'display_order',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'title_th', type: 'string', label: 'หัวข้อ (ไทย)' },
      { col: 'title_en', type: 'string', label: 'หัวข้อ (อังกฤษ)' },
      { col: 'media_url', type: 'string', label: 'ลิงก์รูป/วิดิโอ' },
      { col: 'display_order', type: 'number', label: 'ลำดับ' },
      { col: 'duration_ms', type: 'number', label: 'ระยะเวลา (ms)' },
      { col: 'transition', type: 'string', label: 'เอฟเฟกต์' },
      { col: 'is_published', type: 'boolean', label: 'เผยแพร่แล้ว' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'applications',
    labelTh: 'ใบสมัครเรียนออนไลน์ (Applications)',
    description: 'ข้อมูลผู้สมัครเรียนใหม่ รอตรวจสอบและอนุมัติการรับสมัคร',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'status', type: 'string', label: 'สถานะใบสมัคร' },
      { col: 'course', type: 'string', label: 'สาขาวิชาที่สมัคร' },
      { col: 'education_level', type: 'string', label: 'ระดับ (ปวช./ปวส.)' },
      { col: 'prefix', type: 'string', label: 'คำนำหน้า' },
      { col: 'first_name', type: 'string', label: 'ชื่อ' },
      { col: 'last_name', type: 'string', label: 'นามสกุล' },
      { col: 'id_card', type: 'string', label: 'เลขบัตรประชาชน' },
      { col: 'birth_date', type: 'string', label: 'วันเกิด' },
      { col: 'phone', type: 'string', label: 'เบอร์โทร' },
      { col: 'email', type: 'string', label: 'อีเมล' },
      { col: 'address', type: 'string', label: 'ที่อยู่' },
      { col: 'gpa', type: 'number', label: 'เกรดเฉลี่ย GPA' },
      { col: 'previous_school', type: 'string', label: 'โรงเรียนเดิม' },
      { col: 'parent_name', type: 'string', label: 'ชื่อผู้ปกครอง' },
      { col: 'parent_phone', type: 'string', label: 'เบอร์ผู้ปกครอง' },
      { col: 'created_at', type: 'date', label: 'วันที่ส่งใบสมัคร' },
    ],
  },
  {
    name: 'attendance',
    labelTh: 'การเข้าเรียน (Attendance)',
    description: 'บันทึกการเช็คชื่อเข้าชั้นเรียนของนักศึกษาในแต่ละคาบ',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'student_id', type: 'string', label: 'รหัสนักศึกษา' },
      { col: 'status', type: 'string', label: 'สถานะ (present/absent/late)' },
      { col: 'check_in_time', type: 'date', label: 'เวลาเช็คชื่อ' },
      { col: 'schedule_entry_id', type: 'string', label: 'รหัสคาบเรียน' },
      { col: 'note', type: 'string', label: 'หมายเหตุ' },
      { col: 'recorded_by', type: 'string', label: 'บันทึกโดย' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'grades',
    labelTh: 'ผลการเรียนและเกรด (Grades)',
    description: 'บันทึกเกรดรายวิชาของนักศึกษาในแต่ละภาคเรียน',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'student_id', type: 'string', label: 'รหัสนักศึกษา' },
      { col: 'subject_id', type: 'string', label: 'รหัสวิชา' },
      { col: 'academic_year', type: 'number', label: 'ปีการศึกษา' },
      { col: 'semester', type: 'number', label: 'ภาคเรียน' },
      { col: 'grade_letter', type: 'string', label: 'เกรด (4, 3.5, 3...)' },
      { col: 'grade_point', type: 'number', label: 'แต้มเกรด (4.0, 3.5...)' },
      { col: 'score', type: 'number', label: 'คะแนนที่ได้' },
      { col: 'max_score', type: 'number', label: 'คะแนนเต็ม' },
      { col: 'credits', type: 'number', label: 'หน่วยกิต ณ วันบันทึก' },
      { col: 'conduct', type: 'number', label: 'คุณลักษณะ (0-3)' },
      { col: 'analysis', type: 'number', label: 'คิดวิเคราะห์ (0-3)' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'schedule_entries',
    labelTh: 'ตารางเรียนและตารางสอน (Schedule Entries)',
    description: 'ตารางสอนประจำสัปดาห์ คาบเรียน ห้องเรียน และผู้สอน',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'department_id', type: 'string', label: 'รหัสแผนกวิชา' },
      { col: 'day_of_week', type: 'string', label: 'วัน (จันทร์-ศุกร์)' },
      { col: 'period_start', type: 'number', label: 'คาบเริ่มต้น' },
      { col: 'period_span', type: 'number', label: 'จำนวนคาบ' },
      { col: 'subject_name', type: 'string', label: 'ชื่อวิชา' },
      { col: 'teacher_name', type: 'string', label: 'ชื่ออาจารย์ผู้สอน' },
      { col: 'room_name', type: 'string', label: 'ห้องเรียน' },
      { col: 'subject_id', type: 'string', label: 'รหัสวิชา (FK)' },
      { col: 'teacher_id', type: 'string', label: 'รหัสอาจารย์ (FK)' },
      { col: 'room_id', type: 'string', label: 'รหัสห้องเรียน (FK)' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
      { col: 'updated_at', type: 'date', label: 'แก้ไขเมื่อ' },
    ],
  },
  {
    name: 'academic_calendar',
    labelTh: 'ปฏิทินการศึกษา (Academic Calendar)',
    description: 'กำหนดการกิจกรรมการศึกษา วันเปิดเทอม วันสอบ และวันหยุด (จัดเก็บบน Cloud Supabase)',
    primaryKey: 'id',
    defaultSort: 'display_order',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'title', type: 'string', label: 'ชื่อกิจกรรม/กำหนดการ' },
      { col: 'category', type: 'string', label: 'หมวดหมู่' },
      { col: 'date_display', type: 'string', label: 'ช่วงวันที่แสดงผล' },
      { col: 'start_date', type: 'string', label: 'วันที่เริ่ม' },
      { col: 'end_date', type: 'string', label: 'วันที่สิ้นสุด' },
      { col: 'academic_year', type: 'number', label: 'ปีการศึกษา' },
      { col: 'semester', type: 'string', label: 'ภาคเรียน' },
      { col: 'display_order', type: 'number', label: 'ลำดับแสดง' },
      { col: 'is_published', type: 'boolean', label: 'เผยแพร่' },
      { col: 'description', type: 'string', label: 'รายละเอียด' },
      { col: 'color', type: 'string', label: 'สีธีม (#hex)' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
    ],
  },
  {
    name: 'rooms',
    labelTh: 'ห้องเรียนและอาคาร (Rooms)',
    description: 'รายชื่อห้องเรียน อาคารปฏิบัติการ และความจุของห้อง',
    primaryKey: 'id',
    defaultSort: 'name',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'name', type: 'string', label: 'ชื่อห้องเรียน' },
      { col: 'building', type: 'string', label: 'อาคาร' },
      { col: 'capacity', type: 'number', label: 'ความจุ (คน)' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
    ],
  },
  {
    name: 'user_roles',
    labelTh: 'สิทธิ์ผู้ใช้งาน (User Roles)',
    description: 'กำหนดระดับสิทธิ์ (admin, teacher, student) ของแต่ละบัญชี',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'user_id', type: 'string', label: 'User ID (Auth)' },
      { col: 'role', type: 'string', label: 'ระดับสิทธิ์ (admin/teacher/student)' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
    ],
  },
  {
    name: 'profiles',
    labelTh: 'โปรไฟล์บัญชีผู้ใช้ (Profiles)',
    description: 'ข้อมูลชื่อ เบอร์โทร และตำแหน่งของบัญชีผู้ใช้ในระบบ',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'user_id', type: 'string', label: 'User ID' },
      { col: 'full_name', type: 'string', label: 'ชื่อ-นามสกุล' },
      { col: 'email', type: 'string', label: 'อีเมล' },
      { col: 'phone', type: 'string', label: 'เบอร์โทร' },
      { col: 'position', type: 'string', label: 'ตำแหน่ง' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
    ],
  },
  {
    name: 'notifications',
    labelTh: 'ประวัติการแจ้งเตือน (Notifications)',
    description: 'รายการแจ้งเตือนที่ส่งไปยังนักศึกษา อาจารย์ และผู้ดูแลระบบ',
    primaryKey: 'id',
    defaultSort: 'created_at',
    columns: [
      { col: 'id', type: 'string', label: 'UUID', nullable: false },
      { col: 'user_id', type: 'string', label: 'รหัสผู้รับ' },
      { col: 'title', type: 'string', label: 'หัวข้อแจ้งเตือน' },
      { col: 'message', type: 'string', label: 'ข้อความ' },
      { col: 'type', type: 'string', label: 'ประเภท' },
      { col: 'is_read', type: 'boolean', label: 'อ่านแล้ว' },
      { col: 'link', type: 'string', label: 'ลิงก์เป้าหมาย' },
      { col: 'created_at', type: 'date', label: 'สร้างเมื่อ' },
    ],
  },
];

export const SupabaseStudio: React.FC = () => {
  const { toast } = useToast();

  // Active view mode: 'table' (Table Editor) | 'query' (SQL Console) | 'storage' (Storage Explorer)
  const [activeStudioTab, setActiveStudioTab] = useState<'table' | 'query' | 'storage'>('table');
  const [activeTable, setActiveTable] = useState<string>('students');
  const [tableSearch, setTableSearch] = useState('');

  // Table Data State
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [tableCounts, setTableCounts] = useState<Record<string, number>>({});
  const [latency, setLatency] = useState<number | null>(null);

  // Pagination & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortColumn, setSortColumn] = useState<string>('created_at');
  const [sortAscending, setSortAscending] = useState<boolean>(false);

  // Modal States
  const [insertModalOpen, setInsertModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [activeRow, setActiveRow] = useState<any>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [savingRow, setSavingRow] = useState(false);

  // Query Console State
  const [queryPreset, setQueryPreset] = useState<string>('ping');
  const [queryOutput, setQueryOutput] = useState<any>(null);
  const [runningQuery, setRunningQuery] = useState(false);
  const [queryTime, setQueryTime] = useState<number | null>(null);

  // Storage Explorer State
  const [storageBuckets] = useState<{ id: string; name: string }[]>([
    { id: 'news-media', name: 'news-media (รูปภาพและสื่อข่าวสาร)' },
    { id: 'documents', name: 'documents (ไฟล์เอกสารทางการวิทยาลัย)' },
    { id: 'avatars', name: 'avatars (รูปโปรไฟล์นักศึกษาและอาจารย์)' },
    { id: 'public', name: 'public (ไฟล์สาธารณะทั่วไป)' },
    { id: 'applications', name: 'applications (สไลด์หน้าแรก / เอกสาร / ไฟล์สมัคร)' },
  ]);
  const [activeBucket, setActiveBucket] = useState('news-media');
  const [bucketFiles, setBucketFiles] = useState<any[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  const currentTableMeta = useMemo(() => {
    return SUPABASE_TABLES.find(t => t.name === activeTable) || SUPABASE_TABLES[0];
  }, [activeTable]);

  // Load table counts for sidebar
  const fetchAllTableCounts = async () => {
    const counts: Record<string, number> = {};
    for (const t of SUPABASE_TABLES) {
      try {
        if (t.name === 'academic_calendar') {
          const { count: calCount, error: calErr } = await (supabase.from as any)('academic_calendar').select('*', { count: 'exact', head: true });
          if (!calErr && calCount !== null) {
            counts[t.name] = calCount;
          } else {
            const { count: newsCalCount } = await supabase.from('news').select('*', { count: 'exact', head: true }).eq('category', 'ปฏิทินการศึกษา');
            counts[t.name] = newsCalCount ?? 18;
          }
          continue;
        }

        const { count } = await (supabase.from as any)(t.name).select('*', { count: 'exact', head: true });
        counts[t.name] = count ?? 0;
      } catch {
        counts[t.name] = 0;
      }
    }
    setTableCounts(counts);
  };

  useEffect(() => {
    fetchAllTableCounts();
  }, []);

  // Switch table cleanly resetting pagination and sorting to prevent mismatched column errors
  const handleSelectTable = (tableName: string) => {
    if (tableName === activeTable) return;
    const targetMeta = SUPABASE_TABLES.find(t => t.name === tableName) || SUPABASE_TABLES[0];
    const initialSort = targetMeta.defaultSort || targetMeta.primaryKey || 'id';
    setActiveTable(tableName);
    setPage(1);
    setSearchQuery('');
    setSortColumn(initialSort);
    setSortAscending(false);
  };

  // Fetch Rows for Active Table with strict column validation
  const fetchTableData = async () => {
    setLoading(true);
    const startTime = performance.now();
    try {
      // Validate sortColumn strictly against the active table's actual columns
      const validCols = currentTableMeta.columns.map(c => c.col);
      const effectiveSort = validCols.includes(sortColumn)
        ? sortColumn
        : (currentTableMeta.defaultSort && validCols.includes(currentTableMeta.defaultSort)
            ? currentTableMeta.defaultSort
            : (validCols.includes('created_at')
                ? 'created_at'
                : (validCols.includes('id') ? 'id' : validCols[0])));

      // Sync state if sortColumn was mismatched or stale
      if (sortColumn !== effectiveSort) {
        setSortColumn(effectiveSort);
      }

      if (activeTable === 'academic_calendar') {
        // Try dedicated academic_calendar table first
        try {
          let calQuery = (supabase.from as any)('academic_calendar').select('*', { count: 'exact' });
          if (effectiveSort && validCols.includes(effectiveSort)) {
            calQuery = calQuery.order(effectiveSort, { ascending: sortAscending });
          }
          const from = (page - 1) * pageSize;
          const to = from + pageSize - 1;
          calQuery = calQuery.range(from, to);
          const dedicatedRes = await calQuery;

          if (!dedicatedRes.error && dedicatedRes.data) {
            const endTime = performance.now();
            setLatency(Math.round(endTime - startTime));
            setRows(dedicatedRes.data);
            setTotalCount(dedicatedRes.count ?? dedicatedRes.data.length);
            setTableCounts(prev => ({ ...prev, [activeTable]: dedicatedRes.count ?? dedicatedRes.data.length }));
            setLoading(false);
            return;
          }
        } catch {
          // Dedicated table not in schema cache -> proceed to news fallback
        }

        // Dedicated table not in schema cache -> load from news table where category = 'ปฏิทินการศึกษา'
        const { data: newsEvents, error: newsErr } = await supabase
          .from('news')
          .select('*')
          .eq('category', 'ปฏิทินการศึกษา')
          .order('created_at', { ascending: false });

        const endTime = performance.now();
        setLatency(Math.round(endTime - startTime));

        if (newsErr) {
          toast({
            title: "เกิดข้อผิดพลาดในการดึงข้อมูล",
            description: newsErr.message,
            variant: "destructive",
          });
          setRows([]);
          setTotalCount(0);
        } else {
          const parsedRows = (newsEvents || []).map(item => {
            let extra: any = {};
            try {
              extra = typeof item.content === 'string' ? JSON.parse(item.content) : (item.content || {});
            } catch {
              extra = {};
            }
            return {
              id: item.id,
              title: item.title,
              category: extra.category || 'general',
              date_display: extra.date_display || '',
              start_date: extra.start_date || '',
              end_date: extra.end_date || '',
              academic_year: Number(extra.academic_year) || 2569,
              semester: extra.semester || 'ภาคเรียนที่ 1',
              description: extra.description || '',
              color: extra.color || '#8b0000',
              display_order: Number(extra.display_order ?? 0),
              is_published: item.is_published ?? true,
              created_at: item.created_at,
              _isVirtualCalendar: true,
            };
          });

          // Sort rows safely using validated effectiveSort
          if (effectiveSort && validCols.includes(effectiveSort)) {
            parsedRows.sort((a: any, b: any) => {
              const valA = a[effectiveSort] ?? '';
              const valB = b[effectiveSort] ?? '';
              if (valA < valB) return sortAscending ? -1 : 1;
              if (valA > valB) return sortAscending ? 1 : -1;
              return 0;
            });
          }

          const from = (page - 1) * pageSize;
          const to = from + pageSize;
          const pagedRows = parsedRows.slice(from, to);

          setRows(pagedRows);
          setTotalCount(parsedRows.length);
          setTableCounts(prev => ({ ...prev, [activeTable]: parsedRows.length }));
        }
        setLoading(false);
        return;
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = (supabase.from as any)(activeTable)
        .select('*', { count: 'exact' });

      // Apply sorting ONLY with strictly validated column
      if (effectiveSort && validCols.includes(effectiveSort)) {
        query = query.order(effectiveSort, { ascending: sortAscending });
      }

      query = query.range(from, to);

      const { data, count, error } = await query;
      const endTime = performance.now();
      setLatency(Math.round(endTime - startTime));

      if (error) {
        toast({
          title: "เกิดข้อผิดพลาดในการดึงข้อมูล",
          description: error.message,
          variant: "destructive",
        });
        setRows([]);
        setTotalCount(0);
      } else {
        setRows(data || []);
        setTotalCount(count ?? (data?.length || 0));
        setTableCounts(prev => ({ ...prev, [activeTable]: count ?? (data?.length || 0) }));
      }
    } catch (err: any) {
      toast({
        title: "การเชื่อมต่อล้มเหลว",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTableData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTable, page, pageSize, sortColumn, sortAscending]);

  // Client-side quick filter on loaded rows
  const displayedRows = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter(row => {
      return Object.values(row).some(val => {
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(q);
      });
    });
  }, [rows, searchQuery]);

  // Handle Sort Toggle
  const handleSort = (colName: string) => {
    if (sortColumn === colName) {
      setSortAscending(!sortAscending);
    } else {
      setSortColumn(colName);
      setSortAscending(true);
    }
  };

  // Open Insert Row Modal
  const handleOpenInsert = () => {
    const initData: Record<string, any> = {};
    currentTableMeta.columns.forEach(col => {
      if (col.col === 'id') {
        initData[col.col] = crypto.randomUUID();
      } else if (col.type === 'boolean') {
        initData[col.col] = true;
      } else if (col.type === 'number') {
        initData[col.col] = 0;
      } else if (col.type === 'date') {
        initData[col.col] = new Date().toISOString();
      } else {
        initData[col.col] = '';
      }
    });
    setFormData(initData);
    setInsertModalOpen(true);
  };

  // Open Edit Row Modal
  const handleOpenEdit = (row: any) => {
    setActiveRow(row);
    setFormData({ ...row });
    setEditModalOpen(true);
  };

  // Submit Insert
  const handleSaveInsert = async () => {
    setSavingRow(true);
    try {
      const payload = { ...formData };
      delete payload._isVirtualCalendar;
      delete payload._backend;

      // Sanitize fields
      Object.keys(payload).forEach(key => {
        if (payload[key] === '' && key !== 'id') {
          payload[key] = null;
        }
      });

      if (activeTable === 'academic_calendar') {
        const dedicatedRes = await (supabase.from as any)('academic_calendar').insert([payload]);
        if (dedicatedRes.error) {
          // Fallback to news table with category 'ปฏิทินการศึกษา'
          const contentJson = JSON.stringify({
            start_date: payload.start_date || '',
            end_date: payload.end_date || '',
            date_display: payload.date_display || '',
            academic_year: Number(payload.academic_year) || 2569,
            semester: payload.semester || 'ภาคเรียนที่ 1',
            category: payload.category || 'general',
            description: payload.description || '',
            color: payload.color || '#8b0000',
            display_order: Number(payload.display_order) || 0,
          });

          const { error: newsErr } = await supabase.from('news').insert([{
            title: payload.title || 'กำหนดการใหม่',
            content: contentJson,
            category: 'ปฏิทินการศึกษา',
            is_published: payload.is_published !== false
          }]);
          if (newsErr) throw newsErr;
        }

        toast({
          title: "บันทึกสำเร็จ",
          description: `เพิ่มกำหนดการในตาราง ${activeTable} เรียบร้อยแล้ว`,
        });
        setInsertModalOpen(false);
        fetchTableData();
        fetchAllTableCounts();
        return;
      }

      const { error } = await (supabase.from as any)(activeTable).insert([payload]);
      if (error) throw error;

      toast({
        title: "บันทึกสำเร็จ",
        description: `เพิ่มแถวใหม่ในตาราง ${activeTable} เรียบร้อยแล้ว`,
      });
      setInsertModalOpen(false);
      fetchTableData();
      fetchAllTableCounts();
    } catch (err: any) {
      toast({
        title: "ไม่สามารถเพิ่มข้อมูลได้",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSavingRow(false);
    }
  };

  // Submit Edit
  const handleSaveEdit = async () => {
    if (!activeRow) return;
    setSavingRow(true);
    try {
      const payload = { ...formData };
      const id = activeRow.id;
      delete payload.id; // Keep primary key immutable
      delete payload._isVirtualCalendar;
      delete payload._backend;

      if (activeTable === 'academic_calendar') {
        const dedicatedRes = await (supabase.from as any)('academic_calendar').update(payload).eq('id', id);
        if (dedicatedRes.error) {
          const contentJson = JSON.stringify({
            start_date: payload.start_date || '',
            end_date: payload.end_date || '',
            date_display: payload.date_display || '',
            academic_year: Number(payload.academic_year) || 2569,
            semester: payload.semester || 'ภาคเรียนที่ 1',
            category: payload.category || 'general',
            description: payload.description || '',
            color: payload.color || '#8b0000',
            display_order: Number(payload.display_order) || 0,
          });

          const { error: newsErr } = await supabase.from('news').update({
            title: payload.title,
            content: contentJson,
            is_published: payload.is_published !== false
          }).eq('id', id);
          if (newsErr) throw newsErr;
        }

        toast({
          title: "อัปเดตสำเร็จ",
          description: `แก้ไขข้อมูลในตาราง ${activeTable} เรียบร้อยแล้ว`,
        });
        setEditModalOpen(false);
        fetchTableData();
        return;
      }

      const { error } = await (supabase.from as any)(activeTable)
        .update(payload)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "อัปเดตสำเร็จ",
        description: `แก้ไขข้อมูลในตาราง ${activeTable} เรียบร้อยแล้ว`,
      });
      setEditModalOpen(false);
      fetchTableData();
    } catch (err: any) {
      toast({
        title: "ไม่สามารถแก้ไขข้อมูลได้",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSavingRow(false);
    }
  };

  // Delete Row
  const handleConfirmDelete = async () => {
    if (!activeRow) return;
    setSavingRow(true);
    try {
      if (activeTable === 'academic_calendar') {
        const dedicatedRes = await (supabase.from as any)('academic_calendar').delete().eq('id', activeRow.id);
        if (dedicatedRes.error) {
          const { error: newsErr } = await supabase.from('news').delete().eq('id', activeRow.id);
          if (newsErr) throw newsErr;
        }

        toast({
          title: "ลบสำเร็จ",
          description: `ลบกำหนดการ ID ${activeRow.id} เรียบร้อยแล้ว`,
        });
        setDeleteConfirmOpen(false);
        fetchTableData();
        fetchAllTableCounts();
        return;
      }

      const { error } = await (supabase.from as any)(activeTable)
        .delete()
        .eq('id', activeRow.id);

      if (error) throw error;

      toast({
        title: "ลบสำเร็จ",
        description: `ลบข้อมูล ID ${activeRow.id} ออกจาก ${activeTable} แล้ว`,
      });
      setDeleteConfirmOpen(false);
      fetchTableData();
      fetchAllTableCounts();
    } catch (err: any) {
      toast({
        title: "ไม่สามารถลบข้อมูลได้",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSavingRow(false);
    }
  };

  const handleCopyCalendarSql = () => {
    const sql = `-- รันคำสั่งนี้ใน Supabase Dashboard > SQL Editor เพื่อสร้างตาราง academic_calendar แยกเฉพาะ
CREATE TABLE IF NOT EXISTS public.academic_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  date_display TEXT NOT NULL,
  academic_year INTEGER NOT NULL DEFAULT 2569,
  semester TEXT NOT NULL DEFAULT 'ภาคเรียนที่ 1',
  category TEXT NOT NULL DEFAULT 'general',
  description TEXT,
  color TEXT DEFAULT '#8b0000',
  is_published BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.academic_calendar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view published academic calendar" ON public.academic_calendar FOR SELECT USING (true);
CREATE POLICY "Authenticated users can manage academic calendar" ON public.academic_calendar FOR ALL TO authenticated USING (true) WITH CHECK (true);`;

    navigator.clipboard.writeText(sql);
    toast({
      title: "คัดลอกคำสั่ง SQL สำเร็จ",
      description: "สามารถนำคำสั่งไปวางและรันใน Supabase Dashboard > SQL Editor เพื่อสร้างตารางแยกได้ทันทีครับ",
    });
  };

  // Export CSV
  const handleExportCSV = () => {
    if (displayedRows.length === 0) {
      toast({ title: "ไม่มีข้อมูลสำหรับดาวน์โหลด" });
      return;
    }
    const headers = Object.keys(displayedRows[0]);
    const csvRows = [
      headers.join(','),
      ...displayedRows.map(row =>
        headers.map(h => {
          const val = row[h];
          if (val === null || val === undefined) return '""';
          const str = String(val).replace(/"/g, '""');
          return `"${str}"`;
        }).join(',')
      )
    ];
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTable}_export_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "ดาวน์โหลด CSV เรียบร้อยแล้ว" });
  };

  // Export JSON
  const handleExportJSON = () => {
    if (displayedRows.length === 0) {
      toast({ title: "ไม่มีข้อมูลสำหรับดาวน์โหลด" });
      return;
    }
    const blob = new Blob([JSON.stringify(displayedRows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTable}_export_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "ดาวน์โหลด JSON เรียบร้อยแล้ว" });
  };

  // Run Query Preset
  const handleRunPreset = async () => {
    setRunningQuery(true);
    const start = performance.now();
    try {
      if (queryPreset === 'ping') {
        const { data, error } = await supabase.from('departments').select('name').limit(1);
        const end = performance.now();
        setQueryTime(Math.round(end - start));
        setQueryOutput({
          status: error ? 'Failed' : 'Connected & Healthy',
          databaseHost: 'adqfgtizpkonkfpkaquk.supabase.co',
          latencyMs: Math.round(end - start),
          protocol: 'HTTPS / PostgREST 12.0',
          ssl: true,
          sampleQuery: 'SELECT name FROM departments LIMIT 1',
          sampleResult: data,
          timestamp: new Date().toISOString(),
        });
      } else if (queryPreset === 'summary') {
        const summary: Record<string, number> = {};
        for (const t of SUPABASE_TABLES) {
          const { count } = await (supabase.from as any)(t.name).select('*', { count: 'exact', head: true });
          summary[t.name] = count || 0;
        }
        const end = performance.now();
        setQueryTime(Math.round(end - start));
        setQueryOutput({
          database: 'P-BAC Production DB (PostgreSQL)',
          totalTablesTracked: SUPABASE_TABLES.length,
          tablesSummary: summary,
          timestamp: new Date().toISOString(),
        });
      } else if (queryPreset === 'unapproved_apps') {
        const { data, count } = await supabase
          .from('applications')
          .select('*', { count: 'exact' })
          .eq('status', 'pending');
        const end = performance.now();
        setQueryTime(Math.round(end - start));
        setQueryOutput({
          query: 'SELECT * FROM applications WHERE status = "pending"',
          pendingCount: count,
          records: data,
        });
      } else if (queryPreset === 'user_roles') {
        const { data, count } = await supabase
          .from('user_roles')
          .select('*, profiles(full_name, email)');
        const end = performance.now();
        setQueryTime(Math.round(end - start));
        setQueryOutput({
          query: 'SELECT * FROM user_roles LEFT JOIN profiles',
          totalRoles: count,
          records: data,
        });
      }
    } catch (err: any) {
      setQueryOutput({ error: err.message });
    } finally {
      setRunningQuery(false);
    }
  };

  // Load Storage Files
  const fetchStorageFiles = async () => {
    setLoadingFiles(true);
    try {
      const { data, error } = await supabase.storage.from(activeBucket).list('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' }
      });
      if (error) {
        setBucketFiles([]);
      } else {
        setBucketFiles(data || []);
      }
    } catch {
      setBucketFiles([]);
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (activeStudioTab === 'storage') {
      fetchStorageFiles();
    }
  }, [activeStudioTab, activeBucket]);

  // Filtered tables for sidebar
  const filteredTables = useMemo(() => {
    if (!tableSearch.trim()) return SUPABASE_TABLES;
    const q = tableSearch.toLowerCase();
    return SUPABASE_TABLES.filter(t => t.name.toLowerCase().includes(q) || t.labelTh.toLowerCase().includes(q));
  }, [tableSearch]);

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div className="bg-white/80 dark:bg-slate-950/65 backdrop-blur-2xl rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-2xl overflow-hidden transition-all duration-300 ">
      {/* ═══════════ TOP COMMAND BAR (Supabase Header) ═══════════ */}
      <div className="p-5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-slate-950/40 backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1C1C1C] dark:bg-slate-950 border border-emerald-500/30 flex items-center justify-center shadow-md shadow-emerald-950/20">
            <IconSupabaseLogo size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                ศูนย์จัดการฐานข้อมูลหลังบ้าน (Supabase Database Studio)
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-bold">
                Live PostgreSQL
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              จัดการทุกตาราง สถิติ บันทึกข้อมูล และพื้นที่จัดเก็บไฟล์ได้โดยตรงโดยไม่ต้องเข้า supabase.com
            </p>
          </div>
        </div>

        {/* Studio Sub-Tabs & Latency */}
        <div className="flex items-center gap-2 flex-wrap">
          {latency !== null && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-[11px] font-mono text-slate-700 dark:text-slate-300 border border-slate-300/60 dark:border-slate-700 ">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{latency} ms</span>
            </div>
          )}

          <div className="flex items-center bg-slate-200/70 dark:bg-slate-800/80 p-1 rounded-xl text-xs font-semibold border border-slate-300/50 dark:border-slate-700 ">
            <button
              type="button"
              onClick={() => setActiveStudioTab('table')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeStudioTab === 'table'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Table size={13} />
              <span>ตารางข้อมูล (Table Editor)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveStudioTab('query');
                handleRunPreset();
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeStudioTab === 'query'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Terminal size={13} />
              <span>คอนโซลตรวจระบบ (Query Console)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioTab('storage')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeStudioTab === 'storage'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <HardDrive size={13} />
              <span>คลังไฟล์จัดเก็บ (Storage)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════ TAB 1: TABLE EDITOR (เหมือน Supabase.com) ═══════════ */}
      {activeStudioTab === 'table' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
          {/* Left Sidebar: Table Navigator (3 cols) */}
          <div className="lg:col-span-3 border-r border-slate-200/80 dark:border-white/10 p-4 bg-slate-50/40 dark:bg-slate-950/35 backdrop-blur-xl space-y-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="ค้นหาตารางในระบบ..."
                className="w-full !pl-9 pr-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 "
              />
            </div>

            <div className="space-y-1 overflow-y-auto max-h-[560px] pr-1">
              <div className="text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500 px-2 py-1">
                รายชื่อตาราง ({filteredTables.length})
              </div>
              {filteredTables.map((t) => {
                const isActive = activeTable === t.name;
                const count = tableCounts[t.name] ?? '-';
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => handleSelectTable(t.name)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all text-xs cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850 hover:text-slate-900 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Table size={13} className={isActive ? 'text-emerald-500' : 'text-slate-400'} />
                      <span className="truncate">{t.name}</span>
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Main Area: Interactive Data Grid (9 cols) */}
          <div className="lg:col-span-9 flex flex-col justify-between p-5 space-y-4">
            {/* Table Header & Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-mono">
                    {currentTableMeta.name}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                    ({currentTableMeta.labelTh})
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1">
                  {currentTableMeta.description}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={fetchTableData}
                  disabled={loading}
                  className="h-8 text-xs gap-1.5 rounded-xl border-slate-200 dark:border-slate-700"
                  title="รีเฟรชข้อมูลล่าสุดจาก Supabase"
                >
                  <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                  <span>รีเฟรช</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCSV}
                  className="h-8 text-xs gap-1.5 rounded-xl border-slate-200 dark:border-slate-700"
                  title="ดาวน์โหลดเป็นไฟล์ CSV"
                >
                  <Download size={12} />
                  <span>CSV</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportJSON}
                  className="h-8 text-xs gap-1.5 rounded-xl border-slate-200 dark:border-slate-700"
                  title="ดาวน์โหลดเป็นไฟล์ JSON"
                >
                  <Download size={12} />
                  <span>JSON</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleOpenInsert}
                  className="h-8 text-xs gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
                >
                  <Plus size={13} />
                  <span>เพิ่มแถวใหม่ (Insert Row)</span>
                </Button>
              </div>
            </div>

            {/* Academic Calendar Cloud Sync Status Banner */}
            {activeTable === 'academic_calendar' && (
              <div className="flex items-center justify-between flex-wrap gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs shadow-xs ">
                <div className="flex items-center gap-2">
                  <Sparkles size={14} className="text-emerald-500 shrink-0" />
                  <span>
                    ตารางปฏิทินการศึกษา ซิงค์สดกับ Supabase Cloud (หมวดหมู่ 'ปฏิทินการศึกษา' ในตาราง news รวม {tableCounts['academic_calendar'] || 18} รายการ)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCalendarSql}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-900 dark:text-emerald-200 text-[11px] font-bold transition-colors cursor-pointer border border-emerald-500/30"
                >
                  <Copy size={11} />
                  <span>คัดลอก SQL สร้างตารางแยก</span>
                </button>
              </div>
            )}

            {/* Live Filter Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาข้อมูลทุกคอลัมน์ในหน้านี้..."
                  className="w-full !pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 "
                />
              </div>

              {/* Page size dropdown */}
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>แสดง:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 text-xs text-foreground focus:outline-none cursor-pointer "
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span>แถว / หน้า</span>
              </div>
            </div>

            {/* Data Grid Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs flex-1 ">
              <div className="overflow-x-auto max-h-[460px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100/80 dark:bg-slate-950/80 text-slate-600 dark:text-slate-400 sticky top-0 z-10 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 select-none">
                    <tr>
                      <th className="px-3 py-2.5 font-bold w-12 text-center text-slate-400 border-r border-slate-200 dark:border-slate-850">
                        #
                      </th>
                      {currentTableMeta.columns.map((col) => {
                        const isSorted = sortColumn === col.col;
                        return (
                          <th
                            key={col.col}
                            onClick={() => handleSort(col.col)}
                            className="px-3 py-2.5 font-mono text-slate-800 dark:text-slate-200 border-r border-slate-200 dark:border-slate-850 cursor-pointer hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                            title={`คลิกเพื่อจัดเรียงตาม ${col.col}`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-semibold">{col.col}</span>
                              <div className="flex items-center gap-1">
                                <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-500 font-sans">
                                  {col.type}
                                </span>
                                {isSorted ? (
                                  sortAscending ? <ArrowUp size={11} className="text-emerald-500" /> : <ArrowDown size={11} className="text-emerald-500" />
                                ) : (
                                  <ArrowUpDown size={10} className="opacity-30" />
                                )}
                              </div>
                            </div>
                          </th>
                        );
                      })}
                      <th className="px-3 py-2.5 font-bold text-center w-20 sticky right-0 bg-slate-100 dark:bg-slate-950 z-20">
                        จัดการ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-850 bg-white dark:bg-slate-900/60 font-sans">
                    {loading ? (
                      <tr>
                        <td colSpan={currentTableMeta.columns.length + 2} className="py-16 text-center text-slate-400">
                          <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-emerald-500" />
                          <p>กำลังดึงข้อมูลจาก Supabase...</p>
                        </td>
                      </tr>
                    ) : displayedRows.length === 0 ? (
                      <tr>
                        <td colSpan={currentTableMeta.columns.length + 2} className="py-16 text-center text-slate-400">
                          <AlertCircle size={28} className="mx-auto mb-2 opacity-40" />
                          <p className="font-semibold text-slate-600 dark:text-slate-300">ไม่พบแถวข้อมูลในตารางนี้</p>
                          <p className="text-[11px] mt-1">สามารถกดปุ่ม &quot;เพิ่มแถวใหม่ (Insert Row)&quot; ด้านบนเพื่อใส่ข้อมูลเข้าฐานข้อมูล</p>
                        </td>
                      </tr>
                    ) : (
                      displayedRows.map((row, idx) => (
                        <tr
                          key={row.id || idx}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-850/60 transition-colors group"
                        >
                          <td className="px-3 py-2 text-center text-[11px] font-mono text-slate-400 border-r border-slate-100 dark:border-slate-850">
                            {(page - 1) * pageSize + idx + 1}
                          </td>
                          {currentTableMeta.columns.map((col) => {
                            const val = row[col.col];
                            return (
                              <td
                                key={col.col}
                                className="px-3 py-2 border-r border-slate-100 dark:border-slate-850 max-w-[240px] truncate"
                              >
                                {val === null || val === undefined ? (
                                  <span className="text-slate-300 dark:text-slate-600 italic font-mono text-[10px]">NULL</span>
                                ) : typeof val === 'boolean' ? (
                                  <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                    val
                                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                                  }`}>
                                    {val ? 'TRUE' : 'FALSE'}
                                  </span>
                                ) : col.col === 'id' || col.col.endsWith('_id') ? (
                                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300" title={String(val)}>
                                    {String(val).slice(0, 8)}...
                                  </span>
                                ) : col.type === 'date' ? (
                                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300" title={String(val)}>
                                    {new Date(val).toLocaleDateString('th-TH')}
                                  </span>
                                ) : (
                                  <span className="text-slate-800 dark:text-slate-200" title={String(val)}>
                                    {String(val)}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                          <td className="px-2 py-2 text-center whitespace-nowrap sticky right-0 bg-white group-hover:bg-slate-50 dark:bg-slate-900 dark:group-hover:bg-slate-850 border-l border-slate-200 dark:border-slate-850">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(row)}
                                className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-emerald-600 transition-colors"
                                title="แก้ไขแถวนี้"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveRow(row);
                                  setDeleteConfirmOpen(true);
                                }}
                                className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500/70 hover:text-red-600 transition-colors"
                                title="ลบแถวนี้"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                แสดง {displayedRows.length > 0 ? (page - 1) * pageSize + 1 : 0} ถึง{' '}
                {Math.min(page * pageSize, totalCount)} จากทั้งหมด {totalCount.toLocaleString()} แถว
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="h-8 w-8 p-0 rounded-xl"
                  title="หน้าก่อนหน้า"
                >
                  <ChevronLeft size={14} />
                </Button>
                <span className="font-mono text-xs px-2">
                  หน้า {page} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  className="h-8 w-8 p-0 rounded-xl"
                  title="หน้าถัดไป"
                >
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════ TAB 2: QUERY & MAINTENANCE CONSOLE ═══════════ */}
      {activeStudioTab === 'query' && (
        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Terminal size={16} className="text-emerald-500" />
                คำสั่งตรวจสอบฐานข้อมูลและประสิทธิภาพ (Database Diagnostics & Health Check)
              </h3>
              <p className="text-xs text-slate-500">
                ทดสอบการเชื่อมต่อ ตรวจนับเรคคอร์ดรวม และทดสอบ Latency ของ Supabase โดยตรง
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={queryPreset}
                onChange={(e) => setQueryPreset(e.target.value)}
                className="bg-slate-100 dark:bg-slate-850 border border-slate-200 dark:border-slate-700 text-xs rounded-xl px-3 py-2 font-medium cursor-pointer "
              >
                <option value="ping">ทดสอบ Ping & สัญญาณเชื่อมต่อ Supabase</option>
                <option value="summary">สรุปจำนวนเรคคอร์ดทั้งหมดในทุกตาราง</option>
                <option value="unapproved_apps">ตรวจสอบใบสมัครที่ค้างรออนุมัติ</option>
                <option value="user_roles">ตรวจสอบสิทธิ์บัญชีผู้ใช้ (Roles)</option>
              </select>

              <Button
                type="button"
                size="sm"
                onClick={handleRunPreset}
                disabled={runningQuery}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl h-9 gap-1.5"
              >
                <RefreshCw size={12} className={runningQuery ? 'animate-spin' : ''} />
                <span>รันคำสั่ง (Execute)</span>
              </Button>
            </div>
          </div>

          {/* Console Screen Box */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-400 overflow-x-auto shadow-inner min-h-[300px] ">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                <span className="ml-2 font-bold text-slate-300">PostgreSQL Console Output</span>
              </div>
              {queryTime !== null && (
                <span>Execution Time: {queryTime} ms</span>
              )}
            </div>

            <div className="pt-3">
              {runningQuery ? (
                <div className="flex items-center gap-2 text-slate-400 animate-pulse">
                  <RefreshCw size={14} className="animate-spin text-emerald-500" />
                  <span>กำลังประมวลผลคำสั่งบนเซิร์ฟเวอร์ฐานข้อมูล...</span>
                </div>
              ) : queryOutput ? (
                <pre className="whitespace-pre-wrap leading-relaxed text-[11px]">
                  {JSON.stringify(queryOutput, null, 2)}
                </pre>
              ) : (
                <span className="text-slate-500 italic">กดปุ่ม &quot;รันคำสั่ง (Execute)&quot; เพื่อเริ่มทดสอบ</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════ TAB 3: STORAGE BUCKETS EXPLORER ═══════════ */}
      {activeStudioTab === 'storage' && (
        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <HardDrive size={16} className="text-emerald-500" />
                พื้นที่จัดเก็บไฟล์และสื่อ (Supabase Storage Buckets)
              </h3>
              <p className="text-xs text-slate-500">
                เรียกดูไฟล์เอกสาร รูปภาพข่าว และสื่อที่อัปโหลดไว้ใน Supabase Storage
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={fetchStorageFiles}
              disabled={loadingFiles}
              className="h-8 text-xs gap-1.5 rounded-xl"
            >
              <RefreshCw size={12} className={loadingFiles ? 'animate-spin' : ''} />
              <span>รีเฟรชไฟล์</span>
            </Button>
          </div>

          {/* Bucket Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {storageBuckets.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveBucket(b.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeBucket === b.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          {/* Files List */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs ">
            {loadingFiles ? (
              <div className="py-16 text-center text-slate-400">
                <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-emerald-500" />
                <p>กำลังค้นหาไฟล์ใน Storage Bucket...</p>
              </div>
            ) : bucketFiles.length === 0 ? (
              <div className="py-16 text-center text-slate-400 space-y-1">
                <HardDrive size={32} className="mx-auto mb-2 opacity-40 text-emerald-500" />
                <p className="font-semibold text-slate-700 dark:text-slate-300">ไม่มีไฟล์ใน Bucket &quot;{activeBucket}&quot;</p>
                <p className="text-xs text-slate-500">เมื่อมีการอัปโหลดเอกสารหรือรูปภาพใหม่ผ่านหน้าเว็บ ไฟล์จะถูกจัดเก็บใน Bucket นี้โดยอัตโนมัติ</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {bucketFiles.map((f, i) => (
                  <div key={f.name || i} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-850/60 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText size={18} className="text-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{f.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {f.metadata?.size ? `${Math.round(f.metadata.size / 1024)} KB` : 'ไฟล์ทั่วไป'} •{' '}
                          {f.created_at ? new Date(f.created_at).toLocaleDateString('th-TH') : '-'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════ MODAL: INSERT ROW (เพิ่มแถวใหม่) ═══════════ */}
      <Dialog open={insertModalOpen} onOpenChange={setInsertModalOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Plus size={16} className="text-emerald-500" />
              เพิ่มข้อมูลใหม่ในตาราง {currentTableMeta.name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            {currentTableMeta.columns.map((col) => {
              const isReadOnly = col.col === 'created_at' || col.col === 'updated_at';
              return (
                <div key={col.col} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {col.col} <span className="text-[11px] font-normal text-slate-400">({col.label})</span>
                    </Label>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {col.type}
                    </span>
                  </div>

                  {col.type === 'boolean' ? (
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, [col.col]: !p[col.col] }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          formData[col.col]
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {formData[col.col] ? 'TRUE (จริง)' : 'FALSE (เท็จ)'}
                      </button>
                    </div>
                  ) : col.col === 'content' || col.col === 'address' || col.col === 'bio' ? (
                    <Textarea
                      rows={3}
                      value={formData[col.col] || ''}
                      onChange={(e) => setFormData(p => ({ ...p, [col.col]: e.target.value }))}
                      className="text-xs rounded-xl "
                    />
                  ) : (
                    <Input
                      type={col.type === 'number' ? 'number' : 'text'}
                      disabled={isReadOnly}
                      value={formData[col.col] ?? ''}
                      onChange={(e) => setFormData(p => ({
                        ...p,
                        [col.col]: col.type === 'number' ? Number(e.target.value) : e.target.value
                      }))}
                      className="text-xs h-9 rounded-xl font-mono "
                    />
                  )}
                </div>
              );
            })}
          </div>

          <DialogFooter className="gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setInsertModalOpen(false)}
              className="rounded-xl text-xs"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingRow}
              onClick={handleSaveInsert}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl gap-1.5"
            >
              <Check size={13} />
              <span>{savingRow ? 'กำลังบันทึก...' : 'บันทึกแถวใหม่'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════ MODAL: EDIT ROW (แก้ไขแถว) ═══════════ */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Edit3 size={16} className="text-emerald-500" />
              แก้ไขข้อมูลในตาราง {currentTableMeta.name} (ID: {activeRow?.id?.slice(0, 8)}...)
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            {currentTableMeta.columns.map((col) => {
              const isReadOnly = col.col === 'id' || col.col === 'created_at';
              return (
                <div key={col.col} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {col.col} <span className="text-[11px] font-normal text-slate-400">({col.label})</span>
                    </Label>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {col.type} {isReadOnly && '(Read-Only)'}
                    </span>
                  </div>

                  {col.type === 'boolean' ? (
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, [col.col]: !p[col.col] }))}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          formData[col.col]
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {formData[col.col] ? 'TRUE (จริง)' : 'FALSE (เท็จ)'}
                      </button>
                    </div>
                  ) : col.col === 'content' || col.col === 'address' || col.col === 'bio' ? (
                    <Textarea
                      rows={3}
                      value={formData[col.col] || ''}
                      onChange={(e) => setFormData(p => ({ ...p, [col.col]: e.target.value }))}
                      className="text-xs rounded-xl "
                    />
                  ) : (
                    <Input
                      type={col.type === 'number' ? 'number' : 'text'}
                      disabled={isReadOnly}
                      value={formData[col.col] ?? ''}
                      onChange={(e) => setFormData(p => ({
                        ...p,
                        [col.col]: col.type === 'number' ? Number(e.target.value) : e.target.value
                      }))}
                      className="text-xs h-9 rounded-xl font-mono disabled:opacity-50 "
                    />
                  )}
                </div>
              );
            })}
          </div>

          <DialogFooter className="gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditModalOpen(false)}
              className="rounded-xl text-xs"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingRow}
              onClick={handleSaveEdit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl gap-1.5"
            >
              <Check size={13} />
              <span>{savingRow ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════ MODAL: DELETE ROW CONFIRMATION ═══════════ */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-red-600">
              <AlertCircle size={18} />
              ยืนยันการลบแถวข้อมูลออกจาก Supabase
            </DialogTitle>
          </DialogHeader>
          <div className="py-3 text-xs text-slate-600 dark:text-slate-300 space-y-2">
            <p>คุณต้องการลบข้อมูลนี้ออกจากตาราง <strong>{activeTable}</strong> อย่างถาวรใช่หรือไม่?</p>
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-850 font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all ">
              ID: {activeRow?.id}
            </div>
            <p className="text-red-500 text-[11px]">การกระทำนี้จะลบข้อมูลออกจากฐานข้อมูลจริงทันที และไม่สามารถกู้คืนได้</p>
          </div>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmOpen(false)}
              className="rounded-xl text-xs"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingRow}
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl gap-1.5"
            >
              <Trash2 size={13} />
              <span>{savingRow ? 'กำลังลบ...' : 'ยืนยันลบถาวร'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupabaseStudio;
