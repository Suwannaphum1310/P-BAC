import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import AdminLayout from '@/components/AdminLayout';
import TeacherLayout from '@/components/TeacherLayout';
import { 
  UserCheck, Plus, Search, Edit, Trash2, Loader2, 
  GraduationCap, ImagePlus, X as XIcon, Upload, Users, Shield, 
  Award, RefreshCw, Layers, ExternalLink, FileDown, FileSpreadsheet
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  committeeService,
  CommitteeCategory,
  CommitteeMember
} from '@/services/committeeService';
import { withBase } from '@/utils/basePath';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';

interface Teacher {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  department_id: string | null;
  avatar_url: string | null;
  position: string | null;
  bio: string | null;
  education: string | null;
  specialization: string | null;
  display_order: number;
  is_active: boolean;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

const AdminTeachers = () => {
  const location = useLocation();
  const { toast } = useToast();
  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();
  const isAdminRoute = location.pathname.startsWith('/dashboard');

  // Top Section Mode: 'committees' (Featured) vs 'teachers' (All Teachers)
  const [currentSection, setCurrentSection] = useState<'committees' | 'teachers'>('committees');

  /* ─────────────────────────────────────────────
     COMMITTEE STATE
     ───────────────────────────────────────────── */
  const [categories, setCategories] = useState<CommitteeCategory[]>([]);
  const [members, setMembers] = useState<CommitteeMember[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [committeeSearch, setCommitteeSearch] = useState('');
  
  // Member modal states
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<CommitteeMember | null>(null);
  const [deleteMemberId, setDeleteMemberId] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Category modal states
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CommitteeCategory | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<CommitteeCategory | null>(null);

  // Member form data
  const [memberForm, setMemberForm] = useState<Partial<CommitteeMember>>({
    name: '',
    categoryId: 'directing',
    categoryName: 'คณะกรรมการอำนวยการ',
    committeeRole: 'กรรมการ',
    orderNumber: '',
    collegePosition: '',
    department: '',
    avatarUrl: '',
    phone: '',
    email: '',
    duties: '',
    displayOrder: 1,
    isActive: true,
  });

  // Category form data
  const [categoryForm, setCategoryForm] = useState<Partial<CommitteeCategory>>({
    id: '',
    nameTh: '',
    nameEn: '',
    orderNumber: '',
    description: '',
    officialRef: '',
  });

  /* ─────────────────────────────────────────────
     TEACHER DATABASE STATE (Legacy table)
     ───────────────────────────────────────────── */
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teacherLoading, setTeacherLoading] = useState(true);
  const [teacherSearch, setTeacherSearch] = useState('');
  // ── Load committee data ──
  const loadCommitteeData = () => {
    setCategories(committeeService.getCategories());
    setMembers(committeeService.getMembers());
  };

  // ── Load teachers from Supabase ──
  const fetchTeachers = async () => {
    setTeacherLoading(true);
    try {
      const [teachersRes, deptsRes] = await Promise.all([
        supabase.from('teachers').select('*').order('display_order').order('name'),
        supabase.from('departments').select('*').order('name'),
      ]);

      if (teachersRes.error) throw teachersRes.error;
      if (deptsRes.error) throw deptsRes.error;

      setTeachers(teachersRes.data || []);
      setDepartments(deptsRes.data || []);
    } catch (error) {
      console.error('Error fetching teachers from db:', error);
    } finally {
      setTeacherLoading(false);
    }
  };

  useEffect(() => {
    loadCommitteeData();
    fetchTeachers();

    const handleUpdate = () => loadCommitteeData();
    window.addEventListener('pbac-committees-updated', handleUpdate);
    return () => window.removeEventListener('pbac-committees-updated', handleUpdate);
  }, []);

  /* ─────────────────────────────────────────────
     COMMITTEE HANDLERS
     ───────────────────────────────────────────── */
  const handleOpenMemberModal = (member?: CommitteeMember) => {
    if (member) {
      setEditingMember(member);
      setMemberForm({
        id: member.id,
        name: member.name,
        categoryId: member.categoryId,
        categoryName: member.categoryName,
        committeeRole: member.committeeRole,
        orderNumber: member.orderNumber || '',
        collegePosition: member.collegePosition || '',
        department: member.department || '',
        avatarUrl: member.avatarUrl || '',
        phone: member.phone || '',
        email: member.email || '',
        duties: member.duties || '',
        displayOrder: member.displayOrder || 1,
        isActive: member.isActive ?? true,
      });
    } else {
      setEditingMember(null);
      const defaultCat = categories.find(c => c.id === selectedCategoryFilter && c.id !== 'all') || categories[0] || { id: 'directing', nameTh: 'คณะกรรมการอำนวยการ' };
      setMemberForm({
        name: '',
        categoryId: defaultCat.id,
        categoryName: defaultCat.nameTh,
        committeeRole: 'กรรมการ',
        orderNumber: '',
        collegePosition: '',
        department: '',
        avatarUrl: '',
        phone: '',
        email: '',
        duties: '',
        displayOrder: members.length + 1,
        isActive: true,
      });
    }
    setUploadingAvatar(false);
    setIsMemberModalOpen(true);
  };

  const handleSaveMember = () => {
    if (!memberForm.name?.trim()) {
      toast({ title: 'กรุณากรอกชื่อ-นามสกุล', variant: 'destructive' });
      return;
    }

    const cat = categories.find(c => c.id === memberForm.categoryId);
    const payload: Partial<CommitteeMember> = {
      ...memberForm,
      name: memberForm.name.trim(),
      categoryName: cat?.nameTh || memberForm.categoryName || 'คณะกรรมการอำนวยการ',
      displayOrder: Number(memberForm.displayOrder) || 1,
      isActive: memberForm.isActive ?? true,
    };

    if (editingMember) {
      payload.id = editingMember.id;
    }

    const res = committeeService.saveMember(payload);
    if (res.success) {
      toast({
        title: editingMember ? 'แก้ไขข้อมูลสำเร็จ' : 'เพิ่มกรรมการใหม่สำเร็จ',
        description: `บันทึกข้อมูลของ ${payload.name} เรียบร้อยแล้ว`,
      });
      setIsMemberModalOpen(false);
      loadCommitteeData();
    } else {
      toast({ title: 'เกิดข้อผิดพลาด', description: res.error, variant: 'destructive' });
    }
  };

  const handleDeleteMember = (id: string) => {
    const res = committeeService.deleteMember(id);
    if (res.success) {
      toast({ title: 'ลบข้อมูลเรียบร้อย' });
      setDeleteMemberId(null);
      loadCommitteeData();
    } else {
      toast({ title: 'ไม่สามารถลบข้อมูลได้', variant: 'destructive' });
    }
  };

  const handleToggleMemberActive = (id: string) => {
    const state = committeeService.toggleMemberActive(id);
    toast({ title: state ? 'เปิดการแสดงผลแล้ว' : 'ปิดการแสดงผลแล้ว' });
    loadCommitteeData();
  };

  const handleResetDecree = () => {
    if (window.confirm('คุณต้องการล้างรายชื่อที่แก้ไขไว้ทั้งหมดและคืนค่าข้อมูลเริ่มต้น (คณะกรรมการบริหารสถานศึกษา + ข้อมูลตัวอย่าง DEMO) ใช่หรือไม่? รายชื่อที่กรอกไว้จะหายไปทั้งหมด')) {
      committeeService.resetToOfficialDecree();
      toast({
        title: 'คืนค่าข้อมูลเริ่มต้นแล้ว',
        description: 'รายชื่อถูกคืนค่าเป็นคณะกรรมการบริหารสถานศึกษาและข้อมูลตัวอย่าง (DEMO) ตามค่าเริ่มต้น',
      });
      loadCommitteeData();
    }
  };

  // Avatar upload handler
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const url = await committeeService.uploadAvatar(file);
      if (url) {
        setMemberForm(prev => ({ ...prev, avatarUrl: url }));
        toast({ title: 'อัปโหลดรูปภาพสำเร็จ', description: 'รูปโปรไฟล์พร้อมใช้งานทันที' });
      }
    } catch (err: any) {
      toast({ title: 'อัปโหลดไม่สำเร็จ', description: err.message, variant: 'destructive' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ── Open Category Modal ──
  const handleOpenCategoryModal = (cat?: CommitteeCategory) => {
    if (cat) {
      setEditingCategory(cat);
      setCategoryForm({ ...cat });
    } else {
      setEditingCategory(null);
      setCategoryForm({
        id: `cat_${Date.now()}`,
        nameTh: '',
        nameEn: '',
        orderNumber: String(categories.length + 1),
        description: '',
        officialRef: '',
      });
    }
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = () => {
    if (!categoryForm.nameTh?.trim()) {
      toast({ title: 'กรุณากรอกชื่อหมวดหมู่คณะกรรมการ', variant: 'destructive' });
      return;
    }

    const res = committeeService.saveCategory(categoryForm);
    if (res.success) {
      toast({ title: 'บันทึกหมวดหมู่สำเร็จ' });
      setIsCategoryModalOpen(false);
      loadCommitteeData();
    } else {
      toast({ title: 'บันทึกไม่สำเร็จ', variant: 'destructive' });
    }
  };

  const handleRequestDeleteCategory = (cat: CommitteeCategory) => {
    const memberCount = members.filter(m => m.categoryId === cat.id).length;
    if (memberCount > 0) {
      toast({
        title: 'ไม่สามารถลบหมวดหมู่ได้',
        description: `หมวด "${cat.nameTh}" ยังมีกรรมการอยู่ ${memberCount} ท่าน กรุณาย้ายหรือลบกรรมการในหมวดนี้ก่อน`,
        variant: 'destructive',
      });
      return;
    }
    if (categories.length <= 1) {
      toast({
        title: 'ไม่สามารถลบหมวดหมู่ได้',
        description: 'ระบบต้องมีหมวดหมู่คณะกรรมการอย่างน้อย 1 หมวด',
        variant: 'destructive',
      });
      return;
    }
    setDeleteCategoryTarget(cat);
  };

  const handleDeleteCategory = () => {
    if (!deleteCategoryTarget) return;
    const deletedId = deleteCategoryTarget.id;
    const deletedName = deleteCategoryTarget.nameTh;
    const res = committeeService.deleteCategory(deletedId);
    if (res.success) {
      toast({
        title: 'ลบหมวดหมู่สำเร็จ',
        description: `ลบหมวดหมู่ "${deletedName}" ออกแล้ว`,
      });
      if (selectedCategoryFilter === deletedId) {
        setSelectedCategoryFilter('all');
      }
      setDeleteCategoryTarget(null);
      loadCommitteeData();
    } else {
      toast({
        title: 'ไม่สามารถลบหมวดหมู่ได้',
        description: res.error,
        variant: 'destructive',
      });
    }
  };

  /* ─────────────────────────────────────────────
     TEACHER DATABASE (LEGACY) HANDLERS
     ───────────────────────────────────────────── */
  const handleOpenTeacherModal = (teacher?: Teacher) => {
    if (teacher) {
      const match = members.find(m => m.name === teacher.name || m.email === teacher.email);
      handleOpenMemberModal(match);
    } else {
      handleOpenMemberModal();
    }
  };

  // Filtered lists
  const filteredCommittees = members.filter(m => {
    const matchCat = selectedCategoryFilter === 'all' || m.categoryId === selectedCategoryFilter;
    const q = committeeSearch.toLowerCase().trim();
    const matchSearch = !q ||
      m.name.toLowerCase().includes(q) ||
      m.committeeRole.toLowerCase().includes(q) ||
      (m.collegePosition && m.collegePosition.toLowerCase().includes(q)) ||
      (m.department && m.department.toLowerCase().includes(q)) ||
      (m.categoryName && m.categoryName.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  const filteredTeachers = teachers.filter(t => {
    const q = teacherSearch.toLowerCase().trim();
    return !q ||
      t.name.toLowerCase().includes(q) ||
      (t.email && t.email.toLowerCase().includes(q)) ||
      (t.specialization && t.specialization.toLowerCase().includes(q)) ||
      (t.position && t.position.toLowerCase().includes(q));
  });

  const handleExportDirectoryPdf = async () => {
    if (currentSection === 'committees') {
      if (filteredCommittees.length === 0) {
        toast({ title: 'ไม่มีข้อมูลคณะกรรมการสำหรับส่งออก', variant: 'destructive' });
        return;
      }
      const rows = filteredCommittees.map((m, idx) => ({
        no: idx + 1,
        name: m.name,
        category: m.categoryName || '-',
        committeeRole: m.committeeRole || '-',
        collegePosition: m.collegePosition || '-',
        department: m.department || '-',
      }));
      await exportTableToPdf(
        rows,
        [
          { header: 'ลำดับ', key: 'no' },
          { header: 'ชื่อ-นามสกุล', key: 'name' },
          { header: 'หมวดหมู่คณะกรรมการ', key: 'category' },
          { header: 'บทบาทในคณะกรรมการ', key: 'committeeRole' },
          { header: 'ตำแหน่งในวิทยาลัย', key: 'collegePosition' },
          { header: 'สังกัด/แผนก', key: 'department' },
        ],
        {
          title: 'ทำเนียบคณะกรรมการวิทยาลัยเทคโนโลยีภูเวียงบัณฑิต',
          subtitle: `จำนวนทั้งหมด ${filteredCommittees.length} รายการ`,
          filename: 'pbac_committees',
          orientation: 'landscape',
        }
      );
      toast({ title: 'ดาวน์โหลด PDF ทำเนียบคณะกรรมการเรียบร้อยแล้ว' });
      return;
    }

    if (filteredTeachers.length === 0) {
      toast({ title: 'ไม่มีข้อมูลคณาจารย์สำหรับส่งออก', variant: 'destructive' });
      return;
    }
    const rows = filteredTeachers.map((t, idx) => ({
      no: idx + 1,
      name: t.name,
      position: t.position || '-',
      specialization: t.specialization || '-',
      email: t.email || '-',
      phone: t.phone || '-',
      status: t.is_active ? 'ปฏิบัติหน้าที่' : 'ระงับชั่วคราว',
    }));
    await exportTableToPdf(
      rows,
      [
        { header: 'ลำดับ', key: 'no' },
        { header: 'ชื่อ-นามสกุล', key: 'name' },
        { header: 'ตำแหน่ง', key: 'position' },
        { header: 'สาขา/ความเชี่ยวชาญ', key: 'specialization' },
        { header: 'อีเมล', key: 'email' },
        { header: 'เบอร์โทร', key: 'phone' },
        { header: 'สถานะ', key: 'status' },
      ],
      {
        title: 'ทำเนียบคณาจารย์และบุคลากร',
        subtitle: `จำนวนทั้งหมด ${filteredTeachers.length} ท่าน`,
        filename: 'pbac_teachers',
        orientation: 'landscape',
      }
    );
    toast({ title: 'ดาวน์โหลด PDF รายชื่อคณาจารย์เรียบร้อยแล้ว' });
  };

  const handleExportDirectoryExcel = () => {
    if (currentSection === 'committees') {
      if (filteredCommittees.length === 0) {
        toast({ title: 'ไม่มีข้อมูลคณะกรรมการสำหรับส่งออก', variant: 'destructive' });
        return;
      }
      const rows = filteredCommittees.map((m, idx) => ({
        no: idx + 1,
        name: m.name,
        category: m.categoryName || '-',
        committeeRole: m.committeeRole || '-',
        collegePosition: m.collegePosition || '-',
        department: m.department || '-',
      }));
      exportTableToExcel(
        rows,
        [
          { header: 'ลำดับ', key: 'no' },
          { header: 'ชื่อ-นามสกุล', key: 'name' },
          { header: 'หมวดหมู่คณะกรรมการ', key: 'category' },
          { header: 'บทบาทในคณะกรรมการ', key: 'committeeRole' },
          { header: 'ตำแหน่งในวิทยาลัย', key: 'collegePosition' },
          { header: 'สังกัด/แผนก', key: 'department' },
        ],
        { sheetName: 'คณะกรรมการ', filename: 'pbac_committees' }
      );
      toast({ title: 'ดาวน์โหลด Excel ทำเนียบคณะกรรมการเรียบร้อยแล้ว' });
      return;
    }

    if (filteredTeachers.length === 0) {
      toast({ title: 'ไม่มีข้อมูลคณาจารย์สำหรับส่งออก', variant: 'destructive' });
      return;
    }
    const rows = filteredTeachers.map((t, idx) => ({
      no: idx + 1,
      name: t.name,
      position: t.position || '-',
      education: t.education || '-',
      specialization: t.specialization || '-',
      email: t.email || '-',
      phone: t.phone || '-',
      status: t.is_active ? 'ปฏิบัติหน้าที่' : 'ระงับชั่วคราว',
    }));
    exportTableToExcel(
      rows,
      [
        { header: 'ลำดับ', key: 'no' },
        { header: 'ชื่อ-นามสกุล', key: 'name' },
        { header: 'ตำแหน่ง', key: 'position' },
        { header: 'วุฒิการศึกษา', key: 'education' },
        { header: 'สาขา/ความเชี่ยวชาญ', key: 'specialization' },
        { header: 'อีเมล', key: 'email' },
        { header: 'เบอร์โทร', key: 'phone' },
        { header: 'สถานะ', key: 'status' },
      ],
      { sheetName: 'รายชื่อคณาจารย์', filename: 'pbac_teachers' }
    );
    toast({ title: 'ดาวน์โหลด Excel รายชื่อคณาจารย์เรียบร้อยแล้ว' });
  };

  /* ─────────────────────────────────────────────
     RENDER MAIN CONTENT
     ───────────────────────────────────────────── */
  const ContentBody = (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* HERO BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 p-6 sm:p-8 text-white border border-amber-500/20 shadow-xl ">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              จัดการหมวดหมู่คณะกรรมการและคณาจารย์
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              เพิ่ม แก้ไข และจัดหมวดหมู่คณะกรรมการอำนวยการ คณะกรรมการดำเนินการ และคณาจารย์ผู้สอน พร้อมอัปโหลดรูปภาพ ข้อมูลจะซิงค์กับหน้าทำเนียบสาธารณะ (/teachers) ทันทีแบบเรียลไทม์
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportDirectoryPdf}
              className="bg-white/10 hover:bg-white/20 text-white text-xs border-white/20"
            >
              <FileDown size={14} className="mr-1.5" />
              <span>Export PDF</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportDirectoryExcel}
              className="bg-white/10 hover:bg-white/20 text-white text-xs border-white/20"
            >
              <FileSpreadsheet size={14} className="mr-1.5" />
              <span>Export Excel</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetDecree}
              className="bg-white/10 hover:bg-white/20 text-white text-xs border-white/20"
              title="ล้างรายชื่อคณะกรรมการทั้งหมด"
            >
              <RefreshCw size={14} className="mr-1.5" />
              <span>ล้างข้อมูลคณะกรรมการ</span>
            </Button>

            <Link
              to="/teachers"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-all hover:scale-105"
            >
              <ExternalLink size={14} />
              <span>ดูหน้าสาธารณะ</span>
            </Link>

            <Button
              type="button"
              onClick={() => handleOpenMemberModal()}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-2 transition-all hover:scale-105 cursor-pointer"
            >
              <Plus size={16} className="stroke-[3]" />
              <span>เพิ่มกรรมการใหม่</span>
            </Button>
          </div>
        </div>

        {/* METRICS ROW */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-slate-400 font-medium">กรรมการทั้งหมด</div>
            <div className="text-2xl font-black text-white mt-1 font-mono">{members.length} <span className="text-xs font-normal text-slate-400">ท่าน</span></div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-amber-400 font-medium">หมวดหมู่คณะกรรมการ</div>
            <div className="text-2xl font-black text-amber-300 mt-1 font-mono">{categories.length} <span className="text-xs font-normal text-slate-400">หมวด</span></div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-emerald-400 font-medium">เผยแพร่อยู่</div>
            <div className="text-2xl font-black text-emerald-300 mt-1 font-mono">{members.filter(m => m.isActive !== false).length} <span className="text-xs font-normal text-slate-400">ท่าน</span></div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 ">
            <div className="text-xs text-blue-400 font-medium">อาจารย์ในฐานข้อมูล</div>
            <div className="text-2xl font-black text-blue-300 mt-1 font-mono">{teachers.length} <span className="text-xs font-normal text-slate-400">คน</span></div>
          </div>
        </div>
      </div>

      {/* SECTION TABS: COMMITTEES VS ALL TEACHERS */}
      <div className="flex items-center gap-2 border-b border-border">
        <button
          type="button"
          onClick={() => setCurrentSection('committees')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${
            currentSection === 'committees'
              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Shield size={16} />
          <span>หมวดหมู่คณะกรรมการ ({members.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentSection('teachers')}
          className={`pb-3 px-4 text-sm font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer ${
            currentSection === 'teachers'
              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <GraduationCap size={16} />
          <span>ทำเนียบครูผู้สอน ({teachers.length})</span>
        </button>
      </div>

      {members.some(m => m.isDemo) && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
          <strong>ข้อมูลเริ่มต้น:</strong> หมวด “คณะกรรมการบริหารสถานศึกษา” เป็นข้อมูลจริงจากเอกสารข้อมูลพื้นฐาน หน้า 9 ส่วนรายชื่อที่ติดป้าย DEMO ใช้เพื่อสาธิตการทำงานของหน้า <code>/teachers</code> เท่านั้น ไม่ใช่ข้อมูลบุคลากรจริงของวิทยาลัย และไม่ถูกนำไปอ้างอิงในรายงานฉบับทางการ — แก้ไขหรือลบได้จากหน้านี้
        </div>
      )}

      {/* ═══════════════ SECTION 1: COMMITTEES MANAGEMENT ═══════════════ */}
      {currentSection === 'committees' && (
        <div className="space-y-5">
          {/* Filter & Controls bar */}
          <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-3 ">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="relative flex-1 w-full">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="ค้นหาชื่อกรรมการ, ตำแหน่งในคณะกรรมการ, ตำแหน่งงาน..."
                  value={committeeSearch}
                  onChange={(e) => setCommitteeSearch(e.target.value)}
                  className="pl-10 text-xs sm:text-sm h-10 "
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenCategoryModal()}
                  className="text-xs h-10 gap-1.5"
                >
                  <Plus size={14} />
                  <span>เพิ่มหมวดหมู่ใหม่</span>
                </Button>

                <Button
                  type="button"
                  onClick={() => handleOpenMemberModal()}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-10 gap-1.5"
                >
                  <Plus size={14} />
                  <span>เพิ่มกรรมการ</span>
                </Button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/50">
              <button
                type="button"
                onClick={() => setSelectedCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedCategoryFilter === 'all'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                ทั้งหมด ({members.length})
              </button>

              {categories.map((cat) => {
                const count = members.filter(m => m.categoryId === cat.id).length;
                const isActive = selectedCategoryFilter === cat.id;
                return (
                  <div
                    key={cat.id}
                    className={`inline-flex items-center rounded-xl text-xs font-bold transition-all border ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-muted/60 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat.id)}
                      className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-l-xl cursor-pointer"
                    >
                      <span>{cat.orderNumber ? `${cat.orderNumber}. ` : ''}{cat.nameTh}</span>
                      <span className="text-[10px] opacity-75 font-mono">({count})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDeleteCategory(cat)}
                      title={`ลบหมวดหมู่ ${cat.nameTh}`}
                      aria-label={`ลบหมวดหมู่ ${cat.nameTh}`}
                      className={`p-1.5 pr-2 rounded-r-xl transition-colors cursor-pointer ${
                        isActive
                          ? 'text-slate-950/70 hover:text-red-700 hover:bg-amber-400'
                          : 'text-muted-foreground/60 hover:text-red-500 hover:bg-muted'
                      }`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Committee Members Table */}
          <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden ">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
                  <tr>
                    <th className="px-4 py-3.5">รูป / ชื่อ-นามสกุล</th>
                    <th className="px-4 py-3.5">หมวดหมู่คณะกรรมการ</th>
                    <th className="px-4 py-3.5">ตำแหน่งในคณะกรรมการ</th>
                    <th className="px-4 py-3.5">ตำแหน่งในวิทยาลัย</th>
                    <th className="px-4 py-3.5 text-center">ลำดับ</th>
                    <th className="px-4 py-3.5 text-center">เผยแพร่</th>
                    <th className="px-4 py-3.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCommittees.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-muted-foreground">
                        ไม่พบข้อมูลกรรมการตามเงื่อนไขที่เลือก
                      </td>
                    </tr>
                  ) : (
                    filteredCommittees.map((m) => {
                      const isPres = m.committeeRole.includes('ประธานกรรมการ') && !m.committeeRole.includes('รองประธาน');
                      const isVice = m.committeeRole.includes('รองประธาน');
                      const isSec = m.committeeRole.includes('เลขานุการ');

                      return (
                        <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                          {/* Avatar & Name */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl overflow-hidden bg-muted border border-border shrink-0 flex items-center justify-center relative">
                                {m.avatarUrl ? (
                                  <img src={withBase(m.avatarUrl)} alt={m.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="font-bold text-xs text-muted-foreground">
                                    {m.name.slice(0, 2)}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-foreground truncate flex items-center gap-1.5">
                                  <span className="truncate">{m.name}</span>
                                  {m.isDemo && (
                                    <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-md border border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold">
                                      DEMO
                                    </span>
                                  )}
                                </div>
                                {m.orderNumber && (
                                  <div className="text-[11px] text-muted-foreground font-mono">ลำดับ {m.orderNumber}</div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            <span className="px-2.5 py-1 rounded-lg bg-muted border border-border/60 inline-block font-medium">
                              {m.categoryName}
                            </span>
                          </td>

                          {/* Committee Role */}
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              isPres
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                                : isVice
                                  ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                                  : isSec
                                    ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-700'
                                    : 'bg-muted text-muted-foreground border-border'
                            }`}>
                              {isPres && <Award size={12} />}
                              <span>{m.committeeRole}</span>
                            </span>
                          </td>

                          {/* College Position */}
                          <td className="px-4 py-3 text-xs text-foreground/80">
                            <div>{m.collegePosition || '-'}</div>
                            {m.department && <div className="text-[11px] text-muted-foreground">{m.department}</div>}
                          </td>

                          {/* Order */}
                          <td className="px-4 py-3 text-center font-mono text-xs text-muted-foreground">
                            {m.displayOrder || '-'}
                          </td>

                          {/* Active Status */}
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleMemberActive(m.id)}
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                                m.isActive !== false
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${m.isActive !== false ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                              <span>{m.isActive !== false ? 'เผยแพร่' : 'ซ่อน'}</span>
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenMemberModal(m)}
                                className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                title="แก้ไขข้อมูลกรรมการ"
                              >
                                <Edit size={15} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteMemberId(m.id)}
                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                title="ลบกรรมการ"
                              >
                                <Trash2 size={15} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ SECTION 2: ALL TEACHERS DIRECTORY ═══════════════ */}
      {currentSection === 'teachers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="ค้นหาชื่อครู, สาขาวิชา, ตำแหน่ง..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                className="pl-10 text-xs sm:text-sm h-10 "
              />
            </div>
            <Button
              type="button"
              onClick={() => handleOpenTeacherModal()}
              className="bg-primary text-primary-foreground text-xs sm:text-sm h-10 gap-1.5"
            >
              <Plus size={16} />
              <span>เพิ่มครูผู้สอน</span>
            </Button>
          </div>

          <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden ">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
                  <tr>
                    <th className="px-4 py-3">ชื่อครูผู้สอน</th>
                    <th className="px-4 py-3">ตำแหน่ง</th>
                    <th className="px-4 py-3">สาขาวิชา</th>
                    <th className="px-4 py-3">การติดต่อ</th>
                    <th className="px-4 py-3 text-center">สถานะ</th>
                    <th className="px-4 py-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {teacherLoading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                      </td>
                    </tr>
                  ) : filteredTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-muted-foreground">
                        ไม่พบข้อมูลครูผู้สอน
                      </td>
                    </tr>
                  ) : (
                    filteredTeachers.map((t) => (
                      <tr key={t.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl overflow-hidden bg-muted border border-border shrink-0 flex items-center justify-center">
                              {t.avatar_url ? (
                                <img src={withBase(t.avatar_url)} alt={t.name} className="w-full h-full object-cover" />
                              ) : (
                                <UserCheck size={16} className="text-muted-foreground" />
                              )}
                            </div>
                            <span className="font-bold text-foreground">{t.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{t.position || '-'}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {departments.find(d => d.id === t.department_id)?.name || '-'}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {t.email || t.phone || '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-block w-2.5 h-2.5 rounded-full ${t.is_active !== false ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenTeacherModal(t)}
                              className="h-8 w-8 p-0 text-blue-600"
                            >
                              <Edit size={15} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════ MODAL: ADD / EDIT COMMITTEE MEMBER ═══════════════ */}
      <Dialog open={isMemberModalOpen} onOpenChange={setIsMemberModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto text-left bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Shield className="text-amber-500" size={22} />
              <span>{editingMember ? 'แก้ไขข้อมูลกรรมการ' : 'เพิ่มกรรมการใหม่'}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs sm:text-sm">
            {/* PHOTO UPLOAD & PREVIEW SECTION */}
            <div className="p-4 rounded-2xl border-2 border-dashed border-amber-500/40 bg-amber-500/5 space-y-3 ">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ImagePlus size={16} className="text-amber-500" />
                <span>ช่องใส่รูปภาพประจำตัว (Avatar / Photo)</span>
              </Label>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                {/* Photo Preview Frame */}
                <div className="w-24 h-24 rounded-2xl border-2 border-amber-400 bg-muted overflow-hidden flex items-center justify-center shrink-0 relative shadow-md">
                  {memberForm.avatarUrl ? (
                    <>
                      <img src={withBase(memberForm.avatarUrl)} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setMemberForm(prev => ({ ...prev, avatarUrl: '' }))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-red-600 text-white hover:bg-red-700"
                        title="ลบรูปภาพ"
                      >
                        <XIcon size={12} />
                      </button>
                    </>
                  ) : (
                    <Users size={32} className="text-muted-foreground/60" />
                  )}
                </div>

                {/* Upload & URL Input */}
                <div className="flex-1 w-full space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer shrink-0">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingAvatar}
                        onChange={handleAvatarFileChange}
                      />
                      <div className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs ${
                        uploadingAvatar
                          ? 'bg-muted text-muted-foreground cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-600 text-slate-950 cursor-pointer'
                      } `}>
                        {uploadingAvatar ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        <span>{uploadingAvatar ? 'กำลังอัปโหลด...' : 'เลือกรูปภาพจากเครื่อง'}</span>
                      </div>
                    </label>

                    <span className="text-xs text-muted-foreground">หรือ</span>

                    <Input
                      type="url"
                      placeholder="วาง URL รูปภาพที่นี่..."
                      value={memberForm.avatarUrl || ''}
                      onChange={(e) => setMemberForm(prev => ({ ...prev, avatarUrl: e.target.value }))}
                      className="text-xs flex-1 h-9 font-mono "
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    ระบบจะบีบอัดและปรับขนาดภาพให้อัตโนมัติ รองรับไฟล์ภาพทุกนามสกุล (.jpg, .png, .webp)
                  </p>
                </div>
              </div>
            </div>

            {/* CATEGORY & ROLE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">หมวดหมู่คณะกรรมการ *</Label>
                <select
                  value={memberForm.categoryId}
                  onChange={(e) => {
                    const cat = categories.find(c => c.id === e.target.value);
                    setMemberForm(prev => ({
                      ...prev,
                      categoryId: e.target.value,
                      categoryName: cat?.nameTh || prev.categoryName,
                    }));
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs focus:ring-2 focus:ring-amber-500 "
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.orderNumber ? `${c.orderNumber}. ` : ''}{c.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">ตำแหน่งในคณะกรรมการ *</Label>
                <Input
                  value={memberForm.committeeRole || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, committeeRole: e.target.value }))}
                  placeholder="เช่น ประธานกรรมการ, รองประธาน, กรรมการ, กรรมการและเลขานุการ"
                  className="h-10 text-xs "
                />
              </div>
            </div>

            {/* NAME & ORDER NUMBER */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs font-bold">ชื่อ-นามสกุล *</Label>
                <Input
                  value={memberForm.name || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="กรอกชื่อ-นามสกุลจริง"
                  className="h-10 text-xs font-semibold "
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">ลำดับในคำสั่ง (Order No.)</Label>
                <Input
                  value={memberForm.orderNumber || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, orderNumber: e.target.value }))}
                  placeholder="เช่น ๑.๑, ๑.๒, ๒.๑"
                  className="h-10 text-xs font-mono "
                />
              </div>
            </div>

            {/* COLLEGE POSITION & DEPARTMENT */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">ตำแหน่งในวิทยาลัย</Label>
                <Input
                  value={memberForm.collegePosition || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, collegePosition: e.target.value }))}
                  placeholder="เช่น ผู้อำนวยการวิทยาลัย, รองผู้อำนวยการ, อาจารย์"
                  className="h-10 text-xs "
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">ฝ่ายงาน / สาขาวิชา</Label>
                <Input
                  value={memberForm.department || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, department: e.target.value }))}
                  placeholder="เช่น ฝ่ายบริหารงานวิทยาลัย, สาขาช่างยนต์"
                  className="h-10 text-xs "
                />
              </div>
            </div>

            {/* CONTACTS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">เบอร์โทรศัพท์</Label>
                <Input
                  value={memberForm.phone || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="081-234-5678"
                  className="h-9 text-xs font-mono "
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground">อีเมล</Label>
                <Input
                  value={memberForm.email || ''}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="teacher@pbac.ac.th"
                  className="h-9 text-xs font-mono "
                />
              </div>
            </div>

            {/* DUTIES */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground">หน้าที่ความรับผิดชอบเฉพาะบุคคล</Label>
              <Textarea
                rows={2}
                value={memberForm.duties || ''}
                onChange={(e) => setMemberForm(prev => ({ ...prev, duties: e.target.value }))}
                placeholder="ระบุหน้าที่รับผิดชอบในคณะกรรมการชุดนี้..."
                className="text-xs "
              />
            </div>

            {/* ACTIVE SWITCH & DISPLAY ORDER */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border ">
              <div className="flex items-center gap-3">
                <Switch
                  checked={memberForm.isActive ?? true}
                  onCheckedChange={(checked) => setMemberForm(prev => ({ ...prev, isActive: checked }))}
                />
                <div className="text-xs">
                  <div className="font-bold text-foreground">เปิดเผยแพร่บนหน้าสาธารณะ</div>
                  <div className="text-[11px] text-muted-foreground">แสดงผลบนหน้า /teachers ทันที</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">ลำดับแสดง:</Label>
                <Input
                  type="number"
                  value={memberForm.displayOrder || 1}
                  onChange={(e) => setMemberForm(prev => ({ ...prev, displayOrder: parseInt(e.target.value) || 1 }))}
                  className="w-16 h-8 text-xs font-mono "
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border flex sm:justify-between items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsMemberModalOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveMember}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6"
            >
              บันทึกข้อมูลกรรมการ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════════ MODAL: ADD / EDIT CATEGORY ═══════════════ */}
      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent className="sm:max-w-lg text-left bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Layers className="text-amber-500" size={18} />
              <span>{editingCategory ? 'แก้ไขหมวดหมู่คณะกรรมการ' : 'เพิ่มหมวดหมู่คณะกรรมการใหม่'}</span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="font-bold">ชื่อหมวดหมู่ (ภาษาไทย) *</Label>
              <Input
                value={categoryForm.nameTh || ''}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, nameTh: e.target.value }))}
                placeholder="เช่น คณะกรรมการอำนวยการ, คณะกรรมการดำเนินการ"
                className="h-9 text-xs "
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="font-medium text-muted-foreground">ลำดับหมวดหมู่ (เช่น ๑, ๒, ๓)</Label>
                <Input
                  value={categoryForm.orderNumber || ''}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, orderNumber: e.target.value }))}
                  placeholder="๑"
                  className="h-9 text-xs font-mono "
                />
              </div>
              <div className="space-y-1">
                <Label className="font-medium text-muted-foreground">ชื่อหมวดหมู่ (English)</Label>
                <Input
                  value={categoryForm.nameEn || ''}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, nameEn: e.target.value }))}
                  placeholder="Directing Committee"
                  className="h-9 text-xs "
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="font-medium text-muted-foreground">อ้างอิงคำสั่งวิทยาลัย</Label>
              <Input
                value={categoryForm.officialRef || ''}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, officialRef: e.target.value }))}
                placeholder="เช่น คำสั่งวิทยาลัย ที่ .../๒๕๖๙ (ถ้ามี)"
                className="h-9 text-xs "
              />
            </div>

            <div className="space-y-1">
              <Label className="font-medium text-muted-foreground">ขอบเขตอำนาจหน้าที่ความรับผิดชอบ</Label>
              <Textarea
                rows={3}
                value={categoryForm.description || ''}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="ระบุหน้าที่ของคณะกรรมการชุดนี้..."
                className="text-xs "
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCategoryModalOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveCategory}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
            >
              บันทึกหมวดหมู่
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════════ DELETE CATEGORY CONFIRMATION ═══════════════ */}
      <Dialog open={deleteCategoryTarget !== null} onOpenChange={(open) => !open && setDeleteCategoryTarget(null)}>
        <DialogContent className="sm:max-w-md text-left bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-red-600 flex items-center gap-2">
              <Trash2 size={18} />
              ยืนยันการลบหมวดหมู่คณะกรรมการ
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground py-2 leading-relaxed">
            คุณแน่ใจหรือไม่ว่าต้องการลบหมวดหมู่{' '}
            <span className="font-bold text-foreground">"{deleteCategoryTarget?.nameTh}"</span>{' '}
            ออกจากระบบ? หมวดหมู่นี้ไม่มีกรรมการอยู่ และเมื่อลบแล้วจะไม่แสดงในตัวกรองและหน้าทำเนียบสาธารณะ
          </p>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteCategoryTarget(null)}
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDeleteCategory}
              className="bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              ยืนยันการลบหมวดหมู่
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══════════════ DELETE CONFIRMATION ═══════════════ */}
      <Dialog open={deleteMemberId !== null} onOpenChange={(open) => !open && setDeleteMemberId(null)}>
        <DialogContent className="sm:max-w-md text-left bg-card text-card-foreground border border-border">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-red-600 flex items-center gap-2">
              <Trash2 size={18} />
              ยืนยันการลบกรรมการ
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground py-2">
            คุณแน่ใจหรือไม่ว่าต้องการลบรายชื่อกรรมการท่านนี้ออกจากระบบ?
          </p>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteMemberId(null)}
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => deleteMemberId && handleDeleteMember(deleteMemberId)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              ยืนยันการลบ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  return isAdminRoute ? (
    <AdminLayout title="จัดการหมวดหมู่คณะกรรมการและคณาจารย์">
      {ContentBody}
    </AdminLayout>
  ) : (
    <TeacherLayout title="จัดการหมวดหมู่คณะกรรมการและคณาจารย์">
      {ContentBody}
    </TeacherLayout>
  );
};

export default AdminTeachers;
