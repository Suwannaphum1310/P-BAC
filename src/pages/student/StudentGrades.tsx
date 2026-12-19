import { studentAuthService } from '@/services/studentAuthService';
import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { TrendingUp, Loader2, Award, BookOpen, Target, Star, Download, FileSpreadsheet } from 'lucide-react';
import StudentLayout from '@/components/StudentLayout';
import { exportGradesToPDF } from '@/utils/exportPDF';
import { useExcelExport } from '@/hooks/useExcelExport';
import { toast } from 'sonner';
import { computeGpa, countTopGrades, formatGpa, DEFAULT_CREDITS } from '@/utils/gradeUtils';

interface Student {
  id: string;
  gpa: number | null;
  year: number;
  department_id: string | null;
}

interface Department {
  id: string;
  name: string;
}

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface GradeRow {
  id: string;
  subject_id: string;
  grade_letter: string | null;
  grade_point: number | null;
  credits?: number | null;
  semester: number;
  academic_year: number;
  subjects?: { id: string; name: string; code: string } | null;
}

const StudentGrades = () => {
  const { user, profile } = useAuth();
  const { exportTableToExcel } = useExcelExport();
  const [student, setStudent] = useState<Student | null>(null);
  const [department, setDepartment] = useState<Department | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const studentData = await studentAuthService.getCurrentStudent(user);

      if (studentData) {
        setStudent(studentData);

        // Real grades recorded by teachers — the only source of the student's GPA
        const { data: gradeRows } = await supabase
          .from('grades')
          .select('*, subjects(id, name, code)')
          .eq('student_id', studentData.id)
          .order('academic_year', { ascending: false })
          .order('semester', { ascending: false });

        setGrades((gradeRows as GradeRow[] | null) || []);

        if (studentData.department_id) {
          const { data: deptData } = await supabase
            .from('departments')
            .select('*')
            .eq('id', studentData.department_id)
            .single();

          setDepartment(deptData);

          const { data: subjectsData } = await supabase
            .from('subjects')
            .select('*')
            .eq('department_id', studentData.department_id);

          setSubjects(subjectsData || []);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // GPA is computed from the grades table, never copied from the applicant's previous school
  const gpa = useMemo(() => computeGpa(grades), [grades]);
  const hasGrades = gpa !== null;
  const topGradeCount = useMemo(() => countTopGrades(grades), [grades]);
  const gpaPercent = hasGrades ? Math.round(((gpa as number) / 4) * 100) : 0;

  // Every subject of the student's department + any subject that already has a grade
  const displaySubjects = useMemo(() => {
    const byCode = new Map<string, Subject>();
    subjects.forEach((subject) => byCode.set(subject.code, subject));
    grades.forEach((grade) => {
      const subject = grade.subjects;
      if (subject?.code && !byCode.has(subject.code)) {
        byCode.set(subject.code, subject);
      }
    });
    return Array.from(byCode.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [subjects, grades]);

  const gradeBySubject = useMemo(() => {
    const map = new Map<string, GradeRow>();
    grades.forEach((grade) => map.set(grade.subject_id, grade));
    return map;
  }, [grades]);

  const getGpaColor = (value: number | null, hasValue: boolean) => {
    if (!hasValue) return 'text-muted-foreground';
    if ((value || 0) >= 3.5) return 'text-emerald-600 dark:text-emerald-400';
    if ((value || 0) >= 3.0) return 'text-blue-600 dark:text-blue-400';
    if ((value || 0) >= 2.5) return 'text-amber-600 dark:text-amber-400';
    if ((value || 0) >= 2.0) return 'text-orange-600 dark:text-orange-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getGpaBg = (value: number | null, hasValue: boolean) => {
    if (!hasValue) return 'from-slate-300 to-slate-400';
    if ((value || 0) >= 3.5) return 'from-emerald-400 to-emerald-600';
    if ((value || 0) >= 3.0) return 'from-blue-400 to-blue-600';
    if ((value || 0) >= 2.5) return 'from-amber-400 to-amber-600';
    if ((value || 0) >= 2.0) return 'from-orange-400 to-orange-600';
    return 'from-red-400 to-red-600';
  };

  const getGpaStatus = (value: number | null, hasValue: boolean) => {
    if (!hasValue) return { text: 'ยังไม่มีผลการเรียน', icon: Target };
    if ((value || 0) >= 3.5) return { text: 'ดีเยี่ยม', icon: Award };
    if ((value || 0) >= 3.0) return { text: 'ดี', icon: Star };
    if ((value || 0) >= 2.5) return { text: 'พอใช้', icon: TrendingUp };
    if ((value || 0) >= 2.0) return { text: 'ผ่าน', icon: Target };
    return { text: 'ต้องปรับปรุง', icon: TrendingUp };
  };

  const getGradeColor = (grade: string) => {
    const point = Number(grade);
    if (!Number.isNaN(point)) {
      if (point >= 3.5) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
      if (point >= 2.5) return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      if (point >= 1) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    }
    if (grade === 'ผ') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
    if (grade === 'มผ') return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    if (grade.startsWith('A')) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
    if (grade.startsWith('B')) return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    if (grade.startsWith('C')) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
    if (grade.startsWith('D')) return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
    return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
  };

  const gpaStatus = getGpaStatus(gpa, hasGrades);

  if (loading) {
    return (
      <StudentLayout title="ผลการเรียน">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout title="ผลการเรียน">
      {/* GPA Hero Card — Glassmorphism Style (Same as Teacher/Admin) */}
      <div className="relative overflow-hidden rounded-3xl mb-6 border border-slate-200/90 dark:border-white/10 shadow-lg shadow-slate-200/50 dark:shadow-none ">
        <div className="absolute inset-0 bg-gradient-to-br from-white/85 via-white/75 to-white/90 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 backdrop-blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,21,56,0.12),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(139,21,56,0.25),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.1),transparent_60%)]" />

        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            {/* GPA Circle */}
            <div className="relative">
              <div className={`w-28 h-28 rounded-full bg-gradient-to-br ${getGpaBg(gpa, hasGrades)} p-1 shadow-lg flex items-center justify-center`}>
                <div className="w-24 h-24 rounded-full bg-white dark:bg-slate-900 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-bold ${getGpaColor(gpa, hasGrades)}`}>
                    {formatGpa(gpa)}
                  </span>
                  <span className="text-xs text-muted-foreground">GPA</span>
                </div>
              </div>
              <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/20 flex items-center justify-center text-primary shadow-sm">
                <gpaStatus.icon size={16} />
              </div>
            </div>

            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-white mb-1">{profile?.full_name || 'นักศึกษา'}</h2>
              <p className="text-slate-600 dark:text-white/70 text-sm">{department?.name || 'สาขาวิชา'}</p>
              <p className="text-slate-500 dark:text-white/45 text-xs mt-1">ชั้นปีที่ {student?.year || '-'}</p>
              <div className="mt-2 inline-block bg-primary/10 dark:bg-white/[0.08] border border-primary/20 dark:border-white/[0.1] text-primary dark:text-white/90 px-3 py-1 rounded-full text-xs font-semibold">
                {gpaStatus.text}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                await exportGradesToPDF('grades-content', profile?.full_name || 'นักศึกษา');
                toast.success('ดาวน์โหลดไฟล์ PDF ผลการเรียนเรียบร้อยแล้ว');
              }}
              className="bg-white/90 dark:bg-white/[0.06] backdrop-blur-xl rounded-2xl px-4 py-3 hover:bg-slate-100 dark:hover:bg-white/[0.12] transition-colors cursor-pointer border border-slate-300/80 dark:border-white/[0.08] text-slate-700 dark:text-white shadow-sm dark:shadow-none"
            >
              <Download size={18} className="mx-auto mb-1 text-primary dark:text-white/80" />
              <p className="text-xs font-medium">ดาวน์โหลด PDF</p>
            </button>
            <button
              type="button"
              onClick={() => {
                exportTableToExcel(
                  displaySubjects.map((subject) => {
                    const grade = gradeBySubject.get(subject.id);
                    return {
                      code: subject.code,
                      name: subject.name,
                      credits: grade?.credits ?? DEFAULT_CREDITS,
                      grade: grade?.grade_letter || 'รอประกาศ',
                    };
                  }),
                  [
                    { header: 'รหัสวิชา', key: 'code' },
                    { header: 'ชื่อวิชา', key: 'name' },
                    { header: 'หน่วยกิต', key: 'credits' },
                    { header: 'เกรด', key: 'grade' },
                  ],
                  {
                    filename: `ผลการเรียน_${profile?.full_name || 'student'}`,
                    sheetName: 'Grades',
                  }
                );
                toast.success('ดาวน์โหลดไฟล์ Excel ผลการเรียนเรียบร้อยแล้ว');
              }}
              className="bg-white/90 dark:bg-white/[0.06] backdrop-blur-xl rounded-2xl px-4 py-3 hover:bg-slate-100 dark:hover:bg-white/[0.12] transition-colors cursor-pointer border border-slate-300/80 dark:border-white/[0.08] text-slate-700 dark:text-white shadow-sm dark:shadow-none"
            >
              <FileSpreadsheet size={18} className="mx-auto mb-1 text-emerald-600 dark:text-emerald-400" />
              <p className="text-xs font-medium">ดาวน์โหลด Excel</p>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div id="grades-content">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-card rounded-xl p-4 shadow-sm border border-border/50 text-center hover:shadow-md hover:-translate-y-1 transition-all ">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center mx-auto mb-2">
              <BookOpen size={20} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-blue-600">{displaySubjects.length}</p>
            <p className="text-xs text-muted-foreground">วิชาทั้งหมด</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm border border-border/50 text-center hover:shadow-md hover:-translate-y-1 transition-all ">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Award size={20} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-emerald-600">{topGradeCount}</p>
            <p className="text-xs text-muted-foreground">เกรด A/A+</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm border border-border/50 text-center hover:shadow-md hover:-translate-y-1 transition-all ">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Star size={20} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-amber-600">
              {gpaPercent}%
            </p>
            <p className="text-xs text-muted-foreground">คะแนนรวม</p>
          </div>
        </div>

        {/* GPA Progress Bar */}
        <div className="bg-card rounded-xl p-4 shadow-sm border border-border/50 mb-6 ">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">ความก้าวหน้า GPA</span>
            <span className="text-sm text-muted-foreground">
              {formatGpa(gpa)} / 4.00
            </span>
          </div>
          <div className="h-4 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full bg-gradient-to-r ${getGpaBg(gpa, hasGrades)} rounded-full transition-all duration-1000 relative`}
              style={{ width: `${gpaPercent}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
            </div>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>0.00</span>
            <span>2.00</span>
            <span>4.00</span>
          </div>
        </div>

        {/* Subjects Table */}
        <div className="bg-card rounded-xl shadow-sm border border-border/50 overflow-hidden ">
          <div className="px-6 py-4 border-b border-border/50">
            <h3 className="font-semibold flex items-center gap-2">
              <BookOpen size={18} className="text-primary" />
              รายวิชาที่ลงทะเบียน
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-medium text-muted-foreground">รหัสวิชา</th>
                  <th className="text-left px-6 py-3 text-sm font-medium text-muted-foreground">ชื่อวิชา</th>
                  <th className="text-center px-6 py-3 text-sm font-medium text-muted-foreground">หน่วยกิต</th>
                  <th className="text-center px-6 py-3 text-sm font-medium text-muted-foreground">เกรด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {displaySubjects.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-12 text-muted-foreground">
                      <BookOpen size={48} className="mx-auto mb-3 opacity-30" />
                      <p>ยังไม่มีข้อมูลรายวิชา</p>
                    </td>
                  </tr>
                ) : (
                  displaySubjects.map((subject) => {
                    const grade = gradeBySubject.get(subject.id);
                    return (
                      <tr key={subject.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4">
                          <span className="font-mono text-sm bg-muted px-2 py-1 rounded">
                            {subject.code}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium">{subject.name}</td>
                        <td className="px-6 py-4 text-center text-muted-foreground">{grade?.credits ?? DEFAULT_CREDITS}</td>
                        <td className="px-6 py-4 text-center">
                          {grade?.grade_letter ? (
                            <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${getGradeColor(grade.grade_letter)}`}>
                              {grade.grade_letter}
                            </span>
                          ) : (
                            <span className="px-3 py-1 bg-muted rounded-full text-sm text-muted-foreground">
                              รอประกาศ
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Note */}
        <p className="mt-4 text-xs text-muted-foreground text-center">
          * เกรดเริ่มต้น 0.00 — ผลการเรียนและ GPA จะแสดงเมื่ออาจารย์บันทึกและประกาศผลแล้วเท่านั้น
        </p>
      </div>
    </StudentLayout>
  );
};

export default StudentGrades;
