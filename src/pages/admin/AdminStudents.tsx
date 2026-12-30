import { loadPages } from '@/services/loadAcademicPages';
import { AcademicArchive, ArchiveImpact, changeArchive } from '@/components/admin/AcademicArchive';
import { useStaff } from '@/components/StaffBoundary';
import { hasDuty } from '@/utils/staffAccess';
import { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { Users, Plus, Search, Edit, Archive, Loader2, FileDown, KeyRound, Copy, RefreshCw, Lock, UserCheck, TrendingUp, Award, LogIn } from 'lucide-react';
import { studentAuthService, generateEasyPassword } from '@/services/studentAuthService';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import { computeGpa } from '@/utils/gradeUtils';
import { withBase } from '@/utils/basePath';

interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  department_id: string | null;
  year: number;
  gpa: number | null;
  status: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  birth_date: string | null;
  enrollment_date: string | null;
  education_level?: string | null;
}

interface Department {
  id: string;
  name: string;
  code: string;
}

const AdminStudents = () => {
  const allGrades = hasDuty(useStaff(), 'academic');
  const { toast } = useToast();
  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();
  const [switchingStudent, setSwitchingStudent] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [passwordDialog, setPasswordDialog] = useState<{
    isOpen: boolean;
    student: Student | null;
    studentIdInput: string;
    newPassword: string;
    isSaving: boolean;
    credentialUpdatedAt: string | null;
  }>({
    isOpen: false,
    student: null,
    studentIdInput: '',
    newPassword: '',
    isSaving: false,
    credentialUpdatedAt: null,
  });

  const formatThaiDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return d.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' น.';
    } catch {
      return isoString;
    }
  };

  const handleOpenPasswordDialog = async (student: Student) => {
    setPasswordDialog({
      isOpen: true,
      student,
      studentIdInput: student.student_id,
      newPassword: generateEasyPassword(),
      isSaving: false,
      credentialUpdatedAt: null,
    });

    try {
      const { data } = await supabase.rpc('admin_student_credential_status', {
        _student_db_id: student.id,
      });
      const status = (data || {}) as { ok?: boolean; updated_at?: string | null };
      if (status.ok) {
        setPasswordDialog(prev => ({
          ...prev,
          credentialUpdatedAt: status.updated_at || null,
        }));
      }
    } catch (e) {
      console.warn('Error reading credential status:', e);
    }
  };

  const handleResetPassword = async () => {
    if (!passwordDialog.student) return;
    const cleanId = passwordDialog.studentIdInput.trim();
    const cleanPass = passwordDialog.newPassword.trim();

    if (!cleanId) {
      toast({
        title: "กรุณาระบุรหัสนักศึกษา",
        description: "รหัสนักศึกษาไม่สามารถเว้นว่างได้",
        variant: "destructive",
      });
      return;
    }

    if (cleanPass && cleanPass.length < 4) {
      toast({
        title: "รหัสผ่านสั้นเกินไป",
        description: "รหัสผ่านต้องมีความยาวอย่างน้อย 4 ตัวอักษร",
        variant: "destructive",
      });
      return;
    }

    setPasswordDialog(prev => ({ ...prev, isSaving: true }));
    try {
      const res = await studentAuthService.adminUpdateCredentials(
        passwordDialog.student.id,
        {
          newStudentId: cleanId,
          newPassword: cleanPass || undefined,
        }
      );
      if (!res.success) throw new Error(res.error);

      toast({
        title: "สำเร็จ",
        description: cleanPass
          ? `อัปเดตรหัสนักศึกษา (${cleanId}) และตั้งรหัสผ่านใหม่เรียบร้อยแล้ว`
          : `อัปเดตรหัสนักศึกษา (${cleanId}) เรียบร้อยแล้ว`,
      });
      fetchData();

      setPasswordDialog(prev => ({
        ...prev,
        student: prev.student ? { ...prev.student, student_id: cleanId } : null,
        studentIdInput: cleanId,
        credentialUpdatedAt: cleanPass ? new Date().toISOString() : prev.credentialUpdatedAt,
      }));
    } catch (err: any) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: err.message || 'ไม่สามารถบันทึกข้อมูลได้',
        variant: "destructive",
      });
    } finally {
      setPasswordDialog(prev => ({ ...prev, isSaving: false }));
    }
  };

  const [formData, setFormData] = useState({
    student_id: '',
    first_name: '',
    last_name: '',
    department_id: '',
    year: 1,
    gpa: '',
    status: 'active',
    email: '',
    phone: '',
    address: '',
    birth_date: '',
    education_level: 'ปวช. 1',
  });

  // Fetch students and departments
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [studentsRes, deptsRes, appsRes, gradesRes] = await Promise.all([
        supabase.from('students').select('*').order('student_id'),
        supabase.from('departments').select('*').order('name'),
        supabase
          .from('applications')
          .select('id, first_name, last_name, education_level, birth_date, photo_url, status, created_at')
          .order('created_at', { ascending: false }),
        allGrades ? loadPages((start, end) => supabase.from('grades')
          .select('id, student_id, grade_letter, grade_point, credits', { count: 'exact' })
          .order('id').range(start, end)).catch(() => null) : null,
      ]);

      if (studentsRes.error) throw studentsRes.error;
      if (deptsRes.error) throw deptsRes.error;
      if (appsRes.error) {
        console.warn('Optional applications lookup warning:', appsRes.error);
      }

      const appsList = appsRes.data || [];

      // A registrar without academic access must not derive GPA from a partial grade list.
      const gradesByStudent = new Map<string, { grade_letter: string | null; grade_point: number | null; credits: number | null }[]>();
      (gradesRes ?? []).forEach((row) => {
        const list = gradesByStudent.get(row.student_id) || [];
        list.push({ grade_letter: row.grade_letter, grade_point: row.grade_point, credits: row.credits });
        gradesByStudent.set(row.student_id, list);
      });

      // Auto-assign missing department_id & resolve education_level/profile fields from matched application or address metadata
      const enrichedStudents = (studentsRes.data || []).map(s => {
        let updatedStudent: Student = {
          ...s,
          gpa: allGrades && gradesRes !== null ? computeGpa(gradesByStudent.get(s.id) || []) ?? 0 : s.gpa,
        };

        if (!s.department_id && s.student_id) {
          const upper = s.student_id.toUpperCase();
          let deptId: string | null = null;
          if (upper.startsWith('DBT') || upper.startsWith('DIGB')) deptId = 'f7ee4cdb-2162-435c-af2a-2336d36d6dd9';
          else if (upper.startsWith('AUTO')) deptId = '143dff07-a427-400f-b223-ecf6ffd2bd0d';
          else if (upper.startsWith('ELEC')) deptId = '35d72ebc-12a2-4788-8765-5d394a937c85';
          else if (upper.startsWith('HSM') || upper.startsWith('HEAL')) deptId = 'f52ce2e4-0214-4e6a-8787-444a94a06fdc';
          else if (upper.startsWith('ACCT')) deptId = '08112e4b-653e-43d0-bf16-d124cd2bb672';

          if (deptId) {
            updatedStudent.department_id = deptId;
          }
        }

        const cleanFirst = s.first_name?.trim();
        const cleanLast = s.last_name?.trim();

        const matchingApp =
          appsList.find(
            a =>
              a.first_name?.trim() === cleanFirst &&
              a.last_name?.trim() === cleanLast &&
              (a.status === 'student_created' || a.status === 'approved')
          ) ||
          appsList.find(a => a.first_name?.trim() === cleanFirst && a.last_name?.trim() === cleanLast);

        let manualOverride: string | null = null;
        try {
          manualOverride = localStorage.getItem(`pbac_student_level_manual_${s.id}`);
        } catch {}

        // Priority: explicit admin override -> metadata educationLevel -> matching application's education_level -> DB column (if present)
        const resolvedEducationLevel =
          manualOverride ||
          matchingApp?.education_level ||
          (s as any).education_level ||
          null;

        if (resolvedEducationLevel) {
          updatedStudent.education_level = resolvedEducationLevel;
        }

        if (matchingApp) {
          if (!s.birth_date && matchingApp.birth_date) {
            updatedStudent.birth_date = matchingApp.birth_date;
          }

          // ไม่คัดลอกรูปจากใบสมัครมาเป็น avatar สาธารณะ (รูปเป็นข้อมูลส่วนบุคคล)
        }

        // Refreshing the list after an archive or restore must not write inferred profile data.
        return updatedStudent;
      });

      setStudents(enrichedStudents);
      setDepartments(deptsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลได้",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (student?: Student) => {
    if (student) {
      setSelectedStudent(student);
      let defaultDeptId = student.department_id || '';
      if (!defaultDeptId && student.student_id) {
        const upper = student.student_id.toUpperCase();
        if (upper.startsWith('DBT') || upper.startsWith('DIGB')) defaultDeptId = 'f7ee4cdb-2162-435c-af2a-2336d36d6dd9';
        else if (upper.startsWith('AUTO')) defaultDeptId = '143dff07-a427-400f-b223-ecf6ffd2bd0d';
        else if (upper.startsWith('ELEC')) defaultDeptId = '35d72ebc-12a2-4788-8765-5d394a937c85';
        else if (upper.startsWith('HSM') || upper.startsWith('HEAL')) defaultDeptId = 'f52ce2e4-0214-4e6a-8787-444a94a06fdc';
        else if (upper.startsWith('ACCT')) defaultDeptId = '08112e4b-653e-43d0-bf16-d124cd2bb672';
      }
      setFormData({
        student_id: student.student_id,
        first_name: student.first_name,
        last_name: student.last_name,
        department_id: defaultDeptId,
        year: student.year,
        gpa: student.gpa?.toString() || '',
        status: student.status || 'active',
        email: student.email || '',
        phone: student.phone || '',
        address: student.address || '',
        birth_date: student.birth_date || '',
        education_level: student.education_level || 'ปวช. 1',
      });
    } else {
      setSelectedStudent(null);
      setFormData({
        student_id: '',
        first_name: '',
        last_name: '',
        department_id: '',
        year: 1,
        gpa: '',
        status: 'active',
        email: '',
        phone: '',
        address: '',
        birth_date: '',
        education_level: 'ปวช. 1',
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.student_id || !formData.first_name || !formData.last_name) {
      toast({
        title: "ข้อมูลไม่ครบ",
        description: "กรุณากรอกรหัสนักศึกษา ชื่อ และนามสกุล",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const studentData = {
        student_id: formData.student_id.trim(),
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        department_id: formData.department_id || null,
        year: formData.year,
        gpa: formData.gpa ? parseFloat(formData.gpa) : 0,
        status: formData.status,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
      };

      if (selectedStudent) {
        // Update existing student (student_id is immutable once created)
        const { student_id: _lockedStudentId, ...updateData } = studentData;
        const { error } = await supabase
          .from('students')
          .update(updateData)
          .eq('id', selectedStudent.id);

        if (error) throw error;

        if (formData.education_level) {
          await studentAuthService.saveStudentEducationLevel(selectedStudent.id, formData.education_level);
          try {
            localStorage.setItem(`pbac_student_level_manual_${selectedStudent.id}`, formData.education_level);
          } catch {}
        }

        toast({
          title: "บันทึกสำเร็จ",
          description: "อัปเดตข้อมูลนักศึกษาเรียบร้อยแล้ว",
        });
      } else {
        // Insert new student
        const { data: newStu, error } = await supabase
          .from('students')
          .insert(studentData)
          .select()
          .single();

        if (error) throw error;

        let initialPassword = '';
        if (newStu) {
          const credentialResult = await studentAuthService.setupInitialStudentCredentials(
            newStu.id,
            undefined,
            undefined,
            formData.education_level || undefined
          );
          initialPassword = credentialResult.initialPassword;
          if (formData.education_level) {
            try {
              localStorage.setItem(`pbac_student_level_manual_${newStu.id}`, formData.education_level);
            } catch {}
          }
        }

        toast({
          title: "เพิ่มสำเร็จ",
          description: initialPassword
            ? `เพิ่มนักศึกษาใหม่เรียบร้อยแล้ว รหัสผ่านเริ่มต้น: ${initialPassword} (แสดงเพียงครั้งเดียว กรุณาส่งให้นักศึกษา)`
            : "เพิ่มนักศึกษาใหม่เรียบร้อยแล้ว",
          duration: 10000,
        });
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('Error saving student:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: error.message || "ไม่สามารถบันทึกข้อมูลได้",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedStudent) return;

    setSaving(true);
    try {
      await changeArchive('students', selectedStudent.id);
      toast({
        title: "เก็บถาวรแล้ว",
        description: "เก็บถาวรข้อมูลนักศึกษาเรียบร้อยแล้ว",
      });

      setIsDeleteDialogOpen(false);
      setSelectedStudent(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting student:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "เก็บถาวรไม่ได้ กรุณาตรวจสอบสิทธิ์และตารางเรียน",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const openDeleteDialog = (student: Student) => {
    setSelectedStudent(student);
    setIsDeleteDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <Badge variant="outline" className="gap-1.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            กำลังศึกษา
          </Badge>
        );
      case 'inactive':
        return (
          <Badge variant="outline" className="gap-1.5 bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            ลาพักการเรียน
          </Badge>
        );
      case 'graduated':
        return (
          <Badge variant="outline" className="gap-1.5 bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            สำเร็จการศึกษา
          </Badge>
        );
      case 'suspended':
        return (
          <Badge variant="outline" className="gap-1.5 bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            พ้นสภาพ
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch =
      student.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.last_name.toLowerCase().includes(searchTerm.toLowerCase());

    const studentLevel = student.education_level || `ปวช. ${student.year || 1}`;
    const isHvs = studentLevel.includes('ปวส');
    const matchesLevel =
      levelFilter === 'all' ||
      (levelFilter === 'all_pvc' && !isHvs) ||
      (levelFilter === 'all_hvs' && isHvs) ||
      studentLevel === levelFilter;

    return matchesSearch && matchesLevel;
  });

  const getDepartmentName = (deptId: string | null, studentId?: string) => {
    if (deptId) {
      const found = departments.find(d => d.id === deptId);
      if (found) return found.name;
    }
    // Intelligent fallback inferred from student_id prefix
    if (studentId) {
      const upper = studentId.toUpperCase();
      if (upper.startsWith('DBT') || upper.startsWith('DIGB')) return 'เทคโนโลยีธุรกิจดิจิทัล';
      if (upper.startsWith('AUTO')) return 'ช่างยนต์';
      if (upper.startsWith('ELEC')) return 'อิเล็กทรอนิกส์';
      if (upper.startsWith('HSM') || upper.startsWith('HEAL')) return 'การจัดการงานบริการสถานพยาบาล';
      if (upper.startsWith('ACCT')) return 'การบัญชี';
    }
    return '-';
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AcademicArchive kind="students" reload={fetchData} />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Users size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight">จัดการนักศึกษา</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">ทะเบียนประวัตินักศึกษา ระดับการศึกษา และผลการเรียน</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              exportTableToPdf(
                filteredStudents.map(s => ({
                  ...s,
                  education_level: s.education_level || 'ปวช. 1',
                  department_name: getDepartmentName(s.department_id, s.student_id),
                  gpa_display: s.gpa?.toFixed(2) || '-',
                  status_display: s.status === 'active' ? 'Active' : s.status === 'graduated' ? 'Graduated' : s.status,
                })),
                [
                  { header: 'Student ID', key: 'student_id' },
                  { header: 'First Name', key: 'first_name' },
                  { header: 'Last Name', key: 'last_name' },
                  { header: 'Level', key: 'education_level' },
                  { header: 'Department', key: 'department_name' },
                  { header: 'Year', key: 'year' },
                  { header: 'GPA', key: 'gpa_display' },
                  { header: 'Status', key: 'status_display' },
                ],
                {
                  title: 'Student List',
                  subtitle: `Total: ${filteredStudents.length} students`,
                  filename: 'students_list',
                }
              );
              toast({ title: "Export สำเร็จ", description: "ดาวน์โหลดไฟล์ PDF เรียบร้อย" });
            }}
            className="gap-2"
          >
            <FileDown size={18} />
            Export PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              exportTableToExcel(
                filteredStudents.map(s => ({
                  ...s,
                  education_level: s.education_level || 'ปวช. 1',
                  department_name: getDepartmentName(s.department_id, s.student_id),
                  gpa_display: s.gpa?.toFixed(2) || '-',
                  status_display: s.status === 'active' ? 'กำลังศึกษา' : s.status === 'graduated' ? 'สำเร็จการศึกษา' : s.status,
                })),
                [
                  { header: 'รหัสนักศึกษา', key: 'student_id' },
                  { header: 'ชื่อ', key: 'first_name' },
                  { header: 'นามสกุล', key: 'last_name' },
                  { header: 'ระดับ', key: 'education_level' },
                  { header: 'สาขา', key: 'department_name' },
                  { header: 'ชั้นปี', key: 'year' },
                  { header: 'GPA', key: 'gpa_display' },
                  { header: 'สถานะ', key: 'status_display' },
                ],
                { filename: 'students_list' }
              );
              toast({ title: "Export สำเร็จ", description: "ดาวน์โหลดไฟล์ Excel เรียบร้อย" });
            }}
            className="gap-2"
          >
            <FileDown size={18} />
            Export Excel
          </Button>
          <Button onClick={() => handleOpenModal()} className="gap-2">
            <Plus size={18} />
            เพิ่มนักศึกษา
          </Button>
        </div>
      </div>

      {/* Statistics Cards - Executive Unified Style */}
      {(() => {
        const activeCount = students.filter(s => s.status === 'active').length;
        const gpaStudents = students.filter(s => s.gpa !== null && s.gpa > 0);
        const avgGpa = gpaStudents.length > 0
          ? (gpaStudents.reduce((acc, s) => acc + (s.gpa || 0), 0) / gpaStudents.length).toFixed(2)
          : '-';
        const honorsCount = students.filter(s => s.gpa !== null && s.gpa >= 3.5).length;

        const statCards = [
          { label: 'นักศึกษาทั้งหมด', value: students.length, sub: 'คนในระบบ', icon: Users },
          { label: 'กำลังศึกษา', value: activeCount, sub: 'สถานะปกติ', icon: UserCheck },
          { label: 'GPA เฉลี่ยสะสม', value: avgGpa, sub: 'จากที่มีผลการเรียน', icon: TrendingUp },
          { label: 'เกียรตินิยม (≥ 3.50)', value: honorsCount, sub: 'ผลการเรียนดีเด่น', icon: Award },
        ];

        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-xl p-4 sm:p-5 shadow-sm hover:border-primary/30 transition-colors "
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground truncate">{card.label}</p>
                    <p className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight tabular-nums mt-1.5">
                      {card.value}
                    </p>
                    <p className="text-[11px] text-muted-foreground/80 mt-1">{card.sub}</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    <card.icon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Year & Status distribution - Formal Monochrome Bar */}
      <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl px-4 py-3 rounded-xl border border-slate-200/80 dark:border-white/10 mb-5 shadow-sm ">
        <div className="flex flex-wrap gap-y-3 gap-x-5 items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-primary uppercase tracking-wider mr-1">ปวช. (3 ปี)</span>
            {[1, 2, 3].map((yr) => (
              <span
                key={`pvc-${yr}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 tabular-nums"
              >
                <span>ปี {yr}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {students.filter(s => !(s.education_level || '').includes('ปวส') && s.year === yr).length}
                </span>
              </span>
            ))}
          </div>
          <div className="hidden md:block h-5 w-px bg-border" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mr-1">ปวส. (2 ปี)</span>
            {[1, 2].map((yr) => (
              <span
                key={`hvs-${yr}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/[0.08] dark:bg-amber-500/10 border border-amber-500/20 text-slate-700 dark:text-slate-300 tabular-nums"
              >
                <span>ปี {yr}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {students.filter(s => (s.education_level || '').includes('ปวส') && s.year === yr).length}
                </span>
              </span>
            ))}
          </div>
          <div className="hidden md:block h-5 w-px bg-border" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-1">สถานะ</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>กำลังศึกษา</span>
              <span className="font-semibold text-slate-900 dark:text-white">{students.filter(s => s.status === 'active').length}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
              <span>สำเร็จการศึกษา</span>
              <span className="font-semibold text-slate-900 dark:text-white">{students.filter(s => s.status === 'graduated').length}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span>พ้นสภาพ</span>
              <span className="font-semibold text-slate-900 dark:text-white">{students.filter(s => s.status === 'suspended').length}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            placeholder="ค้นหาด้วยรหัส หรือชื่อนักศึกษา..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white/85 dark:bg-slate-900/70 border-slate-200/80 dark:border-white/10 "
          />
        </div>
        <div className="w-full md:w-52">
          <Select value={levelFilter} onValueChange={setLevelFilter}>
            <SelectTrigger className="bg-white/85 dark:bg-slate-900/70 border-slate-200/80 dark:border-white/10 ">
              <SelectValue placeholder="ระดับการศึกษา" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทั้งหมด (ทุกระดับชั้น)</SelectItem>
              <SelectItem value="all_pvc">ปวช. ทั้งหมด (3 ปี)</SelectItem>
              <SelectItem value="all_hvs">ปวส. ทั้งหมด (2 ปี)</SelectItem>
              <SelectItem value="ปวช. 1">ปวช. 1</SelectItem>
              <SelectItem value="ปวช. 2">ปวช. 2</SelectItem>
              <SelectItem value="ปวช. 3">ปวช. 3</SelectItem>
              <SelectItem value="ปวช. 2 (เทียบโอน)">ปวช. 2 (เทียบโอน)</SelectItem>
              <SelectItem value="ปวช. 3 (เทียบโอน)">ปวช. 3 (เทียบโอน)</SelectItem>
              <SelectItem value="ปวส. 1">ปวส. 1</SelectItem>
              <SelectItem value="ปวส. 2">ปวส. 2</SelectItem>
              <SelectItem value="ปวส. 2 (เทียบโอน)">ปวส. 2 (เทียบโอน)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl rounded-xl shadow-sm border border-slate-200/80 dark:border-white/10 overflow-hidden ">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/90 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">รหัสนักศึกษา</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">ชื่อ-นามสกุล</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">ระดับ</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">สาขา</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">ชั้นปี</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">GPA</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">สถานะ</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-muted-foreground">
                    {searchTerm ? 'ไม่พบข้อมูลนักศึกษาที่ค้นหา' : 'ยังไม่มีข้อมูลนักศึกษา'}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors">
                    <td className="px-4 py-3.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">{student.student_id}</td>
                    <td className="px-4 py-3.5 text-sm font-medium text-slate-800 dark:text-slate-200">{student.first_name} {student.last_name}</td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant="outline"
                        className={
                          student.education_level?.includes('ปวส')
                            ? 'bg-primary/10 text-primary dark:text-amber-300 border-primary/25 dark:border-amber-500/30 font-medium'
                            : 'bg-slate-100/80 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 border-slate-300/80 dark:border-white/15 font-medium'
                        }
                      >
                        {student.education_level || 'ปวช. 1'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-700 dark:text-slate-200">{getDepartmentName(student.department_id, student.student_id)}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300 tabular-nums">ปี {student.year}</td>
                    <td className="px-4 py-3.5 text-sm font-mono text-slate-700 dark:text-slate-300 tabular-nums">{student.gpa?.toFixed(2) || '-'}</td>
                    <td className="px-4 py-3.5">{getStatusBadge(student.status)}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenPasswordDialog(student)}
                          className="text-slate-500 dark:text-slate-400 hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/10"
                          title="จัดการ / รีเซ็ตรหัสผ่าน"
                        >
                          <KeyRound size={15} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenModal(student)}
                          className="text-slate-500 dark:text-slate-400 hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/10"
                          title="แก้ไขข้อมูลนักศึกษา"
                        >
                          <Edit size={15} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDeleteDialog(student)}
                          className="text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10"
                          title="เก็บถาวรข้อมูลนักศึกษา"
                        >
                          <Archive size={15} />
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

      {/* Total count */}
      <p className="mt-4 text-sm text-muted-foreground">
        ทั้งหมด {filteredStudents.length} คน
      </p>

      {/* Add/Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedStudent ? 'แก้ไขข้อมูลนักศึกษา' : 'เพิ่มนักศึกษาใหม่'}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="student_id" className="flex items-center gap-1.5">
                  <span>รหัสนักศึกษา *</span>
                  {selectedStudent && (
                    <Lock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                  )}
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="student_id"
                    value={formData.student_id}
                    onChange={(e) => {
                      if (!selectedStudent) {
                        setFormData({ ...formData, student_id: e.target.value });
                      }
                    }}
                    placeholder="เช่น 65123456"
                    disabled={Boolean(selectedStudent)}
                    readOnly={Boolean(selectedStudent)}
                    title={selectedStudent ? 'รหัสนักศึกษาถูกล็อค ไม่สามารถแก้ไขได้' : undefined}
                    className={
                      selectedStudent
                        ? 'pr-8 bg-muted/60 text-muted-foreground cursor-not-allowed disabled:opacity-75 font-mono'
                        : undefined
                    }
                  />
                  {selectedStudent && (
                    <Lock
                      className="h-3.5 w-3.5 text-muted-foreground pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                  )}
                </div>
                {selectedStudent && (
                  <p className="text-[11px] text-muted-foreground mt-1">
                    ล็อคไว้ ไม่สามารถแก้ไขได้
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="education_level">ระดับการศึกษา</Label>
                <Select
                  value={formData.education_level}
                  onValueChange={(value) => {
                    const isHvs = value.includes('ปวส');
                    const matchedYear = value.match(/[1-3]/);
                    const inferredYear = matchedYear ? parseInt(matchedYear[0], 10) : formData.year;
                    const clampedYear = isHvs ? Math.min(inferredYear, 2) : Math.min(inferredYear, 3);
                    setFormData({ ...formData, education_level: value, year: clampedYear });
                  }}
                >
                  <SelectTrigger className="mt-1 ">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ปวช. 1">ปวช. 1</SelectItem>
                    <SelectItem value="ปวช. 2">ปวช. 2</SelectItem>
                    <SelectItem value="ปวช. 3">ปวช. 3</SelectItem>
                    <SelectItem value="ปวช. 2 (เทียบโอน)">ปวช. 2 (เทียบโอน)</SelectItem>
                    <SelectItem value="ปวช. 3 (เทียบโอน)">ปวช. 3 (เทียบโอน)</SelectItem>
                    <SelectItem value="ปวส. 1">ปวส. 1</SelectItem>
                    <SelectItem value="ปวส. 2">ปวส. 2</SelectItem>
                    <SelectItem value="ปวส. 2 (เทียบโอน)">ปวส. 2 (เทียบโอน)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="year">
                  ชั้นปี ({formData.education_level?.includes('ปวส') ? 'ปวส. 2 ปี' : 'ปวช. 3 ปี'})
                </Label>
                <Select
                  value={(formData.education_level?.includes('ปวส') ? Math.min(formData.year, 2) : formData.year).toString()}
                  onValueChange={(value) => {
                    const nextYear = parseInt(value, 10);
                    const isHvs = formData.education_level?.includes('ปวส');
                    const isTransfer = formData.education_level?.includes('เทียบโอน') && nextYear > 1;
                    const nextLevel = isHvs
                      ? `ปวส. ${nextYear}${isTransfer ? ' (เทียบโอน)' : ''}`
                      : `ปวช. ${nextYear}${isTransfer ? ' (เทียบโอน)' : ''}`;
                    setFormData({ ...formData, year: nextYear, education_level: nextLevel });
                  }}
                >
                  <SelectTrigger className="mt-1 ">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(formData.education_level?.includes('ปวส') ? [1, 2] : [1, 2, 3]).map((yr) => (
                      <SelectItem key={yr} value={yr.toString()}>
                        ปี {yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">ชื่อ *</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  placeholder="ชื่อ"
                  className="mt-1 "
                />
              </div>
              <div>
                <Label htmlFor="last_name">นามสกุล *</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  placeholder="นามสกุล"
                  className="mt-1 "
                />
              </div>
            </div>

            <div>
              <Label htmlFor="department">สาขา</Label>
              <Select
                value={formData.department_id}
                onValueChange={(value) => setFormData({ ...formData, department_id: value })}
              >
                <SelectTrigger className="mt-1 ">
                  <SelectValue placeholder="เลือกสาขา" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="gpa">GPA</Label>
                <Input
                  id="gpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  value={formData.gpa}
                  onChange={(e) => setFormData({ ...formData, gpa: e.target.value })}
                  placeholder="0.00 - 4.00"
                  className="mt-1 "
                />
              </div>
              <div>
                <Label htmlFor="status">สถานะ</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger className="mt-1 ">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">กำลังศึกษา</SelectItem>
                    <SelectItem value="inactive">ลาพักการเรียน</SelectItem>
                    <SelectItem value="graduated">สำเร็จการศึกษา</SelectItem>
                    <SelectItem value="suspended">พ้นสภาพ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">อีเมล</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="example@email.com"
                  className="mt-1 "
                />
              </div>
              <div>
                <Label htmlFor="phone">เบอร์โทร</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0812345678"
                  className="mt-1 "
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedStudent ? 'บันทึก' : 'เพิ่ม'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ยืนยันการเก็บถาวร</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            คุณต้องการเก็บถาวรข้อมูลนักศึกษา "{selectedStudent?.first_name} {selectedStudent?.last_name}" ใช่หรือไม่?
          </p>
          {selectedStudent && <ArchiveImpact kind="students" id={selectedStudent.id} />}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              เก็บถาวร
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Password & Student ID Management Dialog */}
      <Dialog
        open={passwordDialog.isOpen}
        onOpenChange={(open) => !open && setPasswordDialog(prev => ({ ...prev, isOpen: false }))}
      >
        <DialogContent className="sm:max-w-3xl md:max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 dark:from-amber-950/40 dark:via-orange-950/30 dark:to-transparent px-6 py-4 border-b border-amber-200/50 dark:border-amber-900/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  จัดการรหัสนักศึกษาและรหัสผ่าน
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  กำหนดรหัสนักศึกษา ตั้งรหัสผ่านใหม่ และตรวจสอบประวัติการเปลี่ยนรหัสผ่าน
                </p>
              </div>
            </div>
            {passwordDialog.student && (
              <div className="hidden sm:flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs bg-white dark:bg-slate-800 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300">
                  ID: {passwordDialog.student.student_id}
                </Badge>
                {getStatusBadge(passwordDialog.student.status)}
              </div>
            )}
          </div>

          {passwordDialog.student && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Student Info & Initial Password Hero Card */}
              <div className="bg-gradient-to-br from-slate-50 to-amber-50/40 dark:from-slate-800/80 dark:to-slate-850 border border-amber-100 dark:border-slate-700/80 rounded-xl p-4 shadow-sm ">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center font-bold text-lg">
                      {passwordDialog.student.first_name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {passwordDialog.student.first_name} {passwordDialog.student.last_name}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({getDepartmentName(passwordDialog.student.department_id, passwordDialog.student.student_id)} • ชั้นปี {passwordDialog.student.year})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                        <span>อีเมล: <span className="font-mono text-slate-700 dark:text-slate-300">{passwordDialog.student.email || '-'}</span></span>
                        <span>โทร: <span className="font-mono text-slate-700 dark:text-slate-300">{passwordDialog.student.phone || '-'}</span></span>
                      </div>
                    </div>
                  </div>

                  {/* Password security status */}
                  <div className="bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-xl p-2.5 px-4 shadow-sm min-w-[200px]">
                    <div className="text-[10px] uppercase tracking-wider font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      สถานะรหัสผ่าน
                    </div>
                    <div className="text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      เข้ารหัสแล้ว • ไม่แสดงบนหน้าจอ
                    </div>
                    <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {passwordDialog.credentialUpdatedAt
                        ? `อัปเดตล่าสุด: ${formatThaiDateTime(passwordDialog.credentialUpdatedAt)}`
                        : 'ยังไม่มีประวัติการตั้งรหัสผ่าน'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2-Column Main Workspace */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column (6 cols): Edit Form */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-amber-600" />
                      กำหนดข้อมูลเข้าสู่ระบบใหม่
                    </h3>
                  </div>

                  {/* Edit Student ID */}
                  <div className="space-y-1.5 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/60 ">
                    <Label htmlFor="admin-student-id" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      รหัสนักศึกษา (Student ID / Username) *
                    </Label>
                    <Input
                      id="admin-student-id"
                      value={passwordDialog.studentIdInput}
                      onChange={(e) => setPasswordDialog(prev => ({ ...prev, studentIdInput: e.target.value }))}
                      placeholder="เช่น 680001 หรือ DIGB260836"
                      className="font-mono tracking-wider font-bold text-base text-primary dark:bg-slate-800 dark:border-slate-700 dark:text-white "
                    />
                    <p className="text-[11px] text-muted-foreground">
                      สามารถแก้ไขเปลี่ยนรหัสนักศึกษาได้ทันที ระบบจะอัปเดตให้อัตโนมัติ
                    </p>
                  </div>

                  {/* Set New Password */}
                  <div className="space-y-1.5 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/60 ">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="admin-new-pass" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        กำหนดรหัสผ่านใหม่ (New Password)
                      </Label>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Input
                          id="admin-new-pass"
                          type="text"
                          value={passwordDialog.newPassword}
                          onChange={(e) => setPasswordDialog(prev => ({ ...prev, newPassword: e.target.value }))}
                          placeholder="เช่น 123456"
                          className="font-mono tracking-wider font-bold text-base dark:bg-slate-800 dark:border-slate-700 dark:text-white "
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setPasswordDialog(prev => ({ ...prev, newPassword: generateEasyPassword() }))}
                        title="สุ่มรหัสผ่าน 6 หลักใหม่"
                        className="gap-1.5 px-3 text-xs shrink-0 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <RefreshCw size={14} />
                        สุ่มรหัส
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      เมื่อกดบันทึก รหัสผ่านนี้จะใช้เป็นรหัสเข้าสู่ระบบทันที
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <Button
                      onClick={handleResetPassword}
                      disabled={passwordDialog.isSaving || switchingStudent}
                      className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-medium shadow-md shadow-amber-600/20 py-2.5 text-sm"
                    >
                      {passwordDialog.isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      บันทึกรหัสนักศึกษาและรหัสผ่านใหม่
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={passwordDialog.isSaving || switchingStudent}
                      onClick={() => {
                        const activeStudentId = passwordDialog.studentIdInput.trim() || passwordDialog.student?.student_id;
                        const textToCopy = `ข้อมูลเข้าสู่ระบบ P-BAC\nชื่อ-นามสกุล: ${passwordDialog.student?.first_name} ${passwordDialog.student?.last_name}\nรหัสนักศึกษา (Username): ${activeStudentId}\nรหัสผ่าน (Password): ${passwordDialog.newPassword}\nเข้าสู่ระบบได้ที่: ${window.location.origin}${withBase('/student-login')}`;
                        navigator.clipboard.writeText(textToCopy);
                        toast({
                          title: "คัดลอกแล้ว",
                          description: "คัดลอกรหัสนักศึกษาและรหัสผ่านไปยังคลิปบอร์ดเรียบร้อยแล้ว",
                        });
                      }}
                      className="w-full gap-2 text-slate-700 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800 text-xs py-2"
                    >
                      <Copy size={15} />
                      คัดลอกข้อมูลรหัสผ่านส่งให้นักศึกษา
                    </Button>

                    <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                      <Button
                        type="button"
                        disabled={passwordDialog.isSaving || switchingStudent || !passwordDialog.student}
                        onClick={async () => {
                          if (!passwordDialog.student || switchingStudent) return;
                          setSwitchingStudent(true);
                          try {
                            const res = await studentAuthService.loginAsStudent(passwordDialog.student);
                            if (!res.success) {
                              toast({
                                title: "ไม่สามารถเข้าสู่ระบบบัญชีนักศึกษาได้",
                                description: res.error || "กรุณาลองใหม่อีกครั้ง",
                                variant: "destructive",
                              });
                              setSwitchingStudent(false);
                              return;
                            }
                            // Keep the newly issued student session; only end the staff Auth session.
                            await supabase.auth.signOut();
                            window.location.assign(withBase('/student'));
                          } catch (err: any) {
                            toast({
                              title: "เกิดข้อผิดพลาด",
                              description: err?.message || "ไม่สามารถสลับบัญชีได้",
                              variant: "destructive",
                            });
                            setSwitchingStudent(false);
                          }
                        }}
                        className="w-full gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-medium shadow-md shadow-emerald-600/20 py-2.5 text-sm"
                      >
                        {switchingStudent ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <LogIn size={16} />
                        )}
                        เข้าสู่ระบบบัญชีนักศึกษานี้ทันที
                      </Button>
                      <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                        * ระบบจะออกจากระบบบัญชีอาจารย์ / ผู้ดูแลระบบปัจจุบันให้อัตโนมัติ
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Column (6 cols): Security guidance */}
                <div className="lg:col-span-6 space-y-3 flex flex-col">
                  <div className="flex items-center justify-between pb-1">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-primary" />
                      ความปลอดภัยของบัญชีนักศึกษา
                    </h3>
                  </div>

                  <div className="flex-1 bg-slate-50/70 dark:bg-slate-850/80 rounded-xl border border-slate-200 dark:border-slate-700/60 p-4 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      ระบบไม่แสดงหรือเก็บรหัสผ่านแบบข้อความธรรมดา
                    </p>
                    <ul className="space-y-2 list-disc pl-4">
                      <li>รหัสผ่านถูกเก็บเป็นค่าแฮชในตาราง <span className="font-mono">student_credentials</span> ซึ่งผู้ใช้ทั่วไปอ่านไม่ได้</li>
                      <li>เมื่อตั้งรหัสผ่านใหม่ ระบบจะยกเลิกเซสชันเดิมของนักศึกษาและบังคับให้เข้าสู่ระบบใหม่</li>
                      <li>หากนักศึกษาลืมรหัสผ่าน ให้ใช้เมนู “ลืมรหัสผ่าน” ที่หน้าเข้าสู่ระบบนักศึกษา หรือให้ผู้ดูแลตั้งรหัสใหม่จากหน้านี้</li>
                      <li>ควรคัดลอกรหัสผ่านที่ตั้งใหม่ส่งให้นักศึกษาเป็นการส่วนตัว และไม่เก็บไว้ในเอกสารสาธารณะ</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminStudents;
