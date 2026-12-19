import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Users, Loader2, Search, FileDown, FileSpreadsheet } from 'lucide-react';
import TeacherLayout from '@/components/TeacherLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import { toast } from 'sonner';

interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  department_id: string | null;
  year: number;
  education_level?: string | null;
  email: string | null;
  phone: string | null;
  status: string;
}

interface Department {
  id: string;
  name: string;
  code?: string;
}

const TeacherStudents = () => {
  const { profile } = useAuth();
  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teachingDeptIds, setTeachingDeptIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedLevelYear, setSelectedLevelYear] = useState<string>('all');

  useEffect(() => {
    fetchData();
    const timer = setTimeout(() => setLoading(false), 1500);
    return () => clearTimeout(timer);
  }, [profile]);

  const fetchData = async () => {
    try {
      const teacherName = profile?.full_name || '';
      // Fetch departments and schedule entries to know which departments this teacher teaches
      const [deptsRes, schedulesRes] = await Promise.all([
        supabase.from('departments').select('*'),
        supabase.from('schedule_entries').select('department_id').eq('teacher_name', teacherName),
      ]);

      const depts = deptsRes.data || [];
      setDepartments(depts);

      // Get unique department IDs that this teacher teaches
      const deptIds = [...new Set((schedulesRes.data || []).map(s => s.department_id))];
      setTeachingDeptIds(deptIds);

      // Fetch students from those departments
      if (deptIds.length > 0) {
        const { data: studentsData } = await supabase
          .from('students')
          .select('*')
          .in('department_id', deptIds)
          .order('student_id');

        setStudents(studentsData || []);
      } else {
        // Fallback: show active students
        const { data: studentsData } = await supabase
          .from('students')
          .select('*')
          .order('student_id')
          .limit(50);

        setStudents(studentsData || []);
      }
    } catch (error) {
      console.error('Error fetching students data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDepartmentName = (deptId: string | null) => {
    if (!deptId) return '-';
    return departments.find(d => d.id === deptId)?.name || '-';
  };

  const getStudentLevelDisplay = (student: Student) => {
    if (student.education_level) return student.education_level;
    const dept = departments.find(d => d.id === student.department_id);
    const isHvs = Boolean(dept?.code?.includes('-HV') || dept?.name?.includes('ปวส'));
    const yr = isHvs ? Math.min(student.year || 1, 2) : Math.min(student.year || 1, 3);
    return isHvs ? `ปวส. ${yr}` : `ปวช. ${yr}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">กำลังศึกษา</Badge>;
      case 'inactive':
        return <Badge className="bg-gray-100 text-gray-700 hover:bg-gray-100">ลาพักการเรียน</Badge>;
      case 'graduated':
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">สำเร็จการศึกษา</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.student_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.last_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDepartment = selectedDepartment === 'all' || student.department_id === selectedDepartment;
    const levelLabel = getStudentLevelDisplay(student);
    const isHvs = levelLabel.includes('ปวส');
    const matchesLevelYear =
      selectedLevelYear === 'all' ||
      (selectedLevelYear === 'pvc' && !isHvs) ||
      (selectedLevelYear === 'hvs' && isHvs) ||
      (selectedLevelYear === 'pvc-1' && !isHvs && student.year === 1) ||
      (selectedLevelYear === 'pvc-2' && !isHvs && student.year === 2) ||
      (selectedLevelYear === 'pvc-3' && !isHvs && student.year === 3) ||
      (selectedLevelYear === 'hvs-1' && isHvs && student.year === 1) ||
      (selectedLevelYear === 'hvs-2' && isHvs && student.year === 2);
    
    return matchesSearch && matchesDepartment && matchesLevelYear;
  });

  // Filter departments to only show ones this teacher teaches
  const teachingDepartments = departments.filter(d => teachingDeptIds.includes(d.id));

  if (loading) {
    return (
      <TeacherLayout title="รายชื่อนักศึกษา">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </TeacherLayout>
    );
  }

  const handleExportStudentsPdf = async () => {
    if (filteredStudents.length === 0) {
      toast.error('ไม่มีรายชื่อนักศึกษาสำหรับส่งออก');
      return;
    }
    const rows = filteredStudents.map((s, idx) => ({
      no: idx + 1,
      student_id: s.student_id,
      full_name: `${s.first_name} ${s.last_name}`,
      department: getDepartmentName(s.department_id),
      year: `ปี ${s.year}`,
      phone: s.phone || '-',
      status: s.status === 'active' ? 'กำลังศึกษา' : s.status === 'graduated' ? 'สำเร็จการศึกษา' : s.status,
    }));
    await exportTableToPdf(
      rows,
      [
        { header: 'ลำดับ', key: 'no' },
        { header: 'รหัสนักศึกษา', key: 'student_id' },
        { header: 'ชื่อ-นามสกุล', key: 'full_name' },
        { header: 'สาขาวิชา', key: 'department' },
        { header: 'ชั้นปี', key: 'year' },
        { header: 'เบอร์โทร', key: 'phone' },
        { header: 'สถานะ', key: 'status' },
      ],
      {
        title: 'รายชื่อนักศึกษาที่สอน',
        subtitle: `อาจารย์ผู้สอน: ${profile?.full_name || 'อาจารย์ผู้สอน'} (${filteredStudents.length} คน)`,
        filename: 'teacher_students',
        orientation: 'landscape',
      }
    );
    toast.success('ดาวน์โหลด PDF รายชื่อนักศึกษาเรียบร้อยแล้ว');
  };

  const handleExportStudentsExcel = () => {
    if (filteredStudents.length === 0) {
      toast.error('ไม่มีรายชื่อนักศึกษาสำหรับส่งออก');
      return;
    }
    const rows = filteredStudents.map((s, idx) => ({
      no: idx + 1,
      student_id: s.student_id,
      full_name: `${s.first_name} ${s.last_name}`,
      department: getDepartmentName(s.department_id),
      year: s.year,
      email: s.email || '-',
      phone: s.phone || '-',
      status: s.status === 'active' ? 'กำลังศึกษา' : s.status === 'graduated' ? 'สำเร็จการศึกษา' : s.status,
    }));
    exportTableToExcel(
      rows,
      [
        { header: 'ลำดับ', key: 'no' },
        { header: 'รหัสนักศึกษา', key: 'student_id' },
        { header: 'ชื่อ-นามสกุล', key: 'full_name' },
        { header: 'สาขาวิชา', key: 'department' },
        { header: 'ชั้นปี', key: 'year' },
        { header: 'อีเมล', key: 'email' },
        { header: 'เบอร์โทร', key: 'phone' },
        { header: 'สถานะ', key: 'status' },
      ],
      { sheetName: 'รายชื่อนักศึกษา', filename: 'teacher_students' }
    );
    toast.success('ดาวน์โหลด Excel รายชื่อนักศึกษาเรียบร้อยแล้ว');
  };

  return (
    <TeacherLayout title="รายชื่อนักศึกษา">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Users className="text-emerald-600" size={28} />
          <h1 className="text-2xl font-semibold text-foreground">รายชื่อนักศึกษาที่สอน</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportStudentsPdf} className="gap-1.5">
            <FileDown size={15} />
            ดาวน์โหลด PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportStudentsExcel} className="gap-1.5">
            <FileSpreadsheet size={15} />
            ดาวน์โหลด Excel
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <Label htmlFor="department">สาขา</Label>
          <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
            <SelectTrigger className="mt-1 ">
              <SelectValue placeholder="ทุกสาขา" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกสาขา</SelectItem>
              {teachingDepartments.map(dept => (
                <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="levelYear">ระดับ / ชั้นปี</Label>
          <Select value={selectedLevelYear} onValueChange={setSelectedLevelYear}>
            <SelectTrigger className="mt-1 ">
              <SelectValue placeholder="ทุกระดับชั้น" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกระดับชั้น (ปวช. 3 ปี / ปวส. 2 ปี)</SelectItem>
              <SelectItem value="pvc">ปวช. ทั้งหมด (3 ปี)</SelectItem>
              <SelectItem value="pvc-1">ปวช. ปี 1</SelectItem>
              <SelectItem value="pvc-2">ปวช. ปี 2</SelectItem>
              <SelectItem value="pvc-3">ปวช. ปี 3</SelectItem>
              <SelectItem value="hvs">ปวส. ทั้งหมด (2 ปี)</SelectItem>
              <SelectItem value="hvs-1">ปวส. ปี 1</SelectItem>
              <SelectItem value="hvs-2">ปวส. ปี 2</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="search">ค้นหา</Label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input
              id="search"
              placeholder="ค้นหาด้วยรหัส หรือชื่อนักศึกษา..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 "
            />
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden ">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">รหัสนักศึกษา</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">ชื่อ-นามสกุล</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">ระดับ</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">สาขา</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">ชั้นปี</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">อีเมล</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">เบอร์โทร</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-muted-foreground">
                    {teachingDeptIds.length === 0 
                      ? 'ไม่มีข้อมูลสาขาที่สอน' 
                      : 'ไม่พบข้อมูลนักศึกษา'}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const levelLabel = getStudentLevelDisplay(student);
                  const isHvs = levelLabel.includes('ปวส');
                  return (
                    <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium">{student.student_id}</td>
                      <td className="px-4 py-3 text-sm">{student.first_name} {student.last_name}</td>
                      <td className="px-4 py-3 text-sm">
                        <Badge variant="outline" className={isHvs ? 'border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10' : ''}>
                          {levelLabel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm">{getDepartmentName(student.department_id)}</td>
                      <td className="px-4 py-3 text-sm">ปี {student.year}</td>
                      <td className="px-4 py-3 text-sm">{student.email || '-'}</td>
                      <td className="px-4 py-3 text-sm">{student.phone || '-'}</td>
                      <td className="px-4 py-3">{getStatusBadge(student.status)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Total count */}
      <p className="mt-4 text-sm text-muted-foreground">
        ทั้งหมด {filteredStudents.length} คน
      </p>
    </TeacherLayout>
  );
};

export default TeacherStudents;
