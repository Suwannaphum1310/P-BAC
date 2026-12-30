import type { Json } from '@/integrations/supabase/types';
import AcademicHistory from '@/components/admin/AcademicHistory';
import { loadPages } from '@/services/loadAcademicPages';
import { normalizeScheduleEntry } from '@/services/scheduleService';
import { useStaff } from '@/components/StaffBoundary';
import { hasDuty } from '@/utils/staffAccess';
import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '@/components/AdminLayout';
import {
  GraduationCap,
  Search,
  Star,
  Loader2,
  Users,
  TrendingUp,
  Award,
  FileDown,
  Printer,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import {
  computeGpa,
  scoreToGrade,
  scoreToActivityResult,
  isActivityCategory,
  isPassingGrade,
  extractErrorMessage,
  isMissingGradeSchemaError,
  SUBJECT_CATEGORY_LABELS,
  SUBJECT_CATEGORY_ORDER,
  type SubjectCategory,
} from '@/utils/gradeUtils';
import { openPab6Report, openPab6BatchReport, type Pab6CumulativeSummary, type Pab6ReportData, type Pab6SubjectRow } from '@/utils/pab6Report';

interface Department {
  id: string;
  name: string;
  code: string | null;
}

interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  department_id: string | null;
  department_name: string;
  department_code: string;
  year: number;
  gpa: number;
  level: 'ปวช' | 'ปวส';
  levelKey: string;
}

interface Subject {
  id: string;
  code: string;
  name: string;
  department_id: string | null;
  credits: number;
  category: SubjectCategory;
  teacher_name: string | null;
  year: number | null;
}

interface GradeRow {
  revision: string;
  id: string;
  student_id: string;
  subject_id: string;
  semester: number;
  academic_year: number;
  grade_letter: string | null;
  grade_point: number | null;
  score: number | null;
  max_score: number;
  credits: number | null;
  conduct: number | null;
  analysis: number | null;
}

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  department_id: string | null;
  credits: number | null;
  category: string | null;
  teacher_name: string | null;
  year: number | null;
}

interface GradeRecord {
  revision: string;
  id: string;
  student_id: string;
  subject_id: string;
  semester: number;
  academic_year: number;
  grade_letter: string | null;
  grade_point: number | null;
  score: number | null;
  max_score: number | null;
  credits: number | null;
  conduct: number | null;
  analysis: number | null;
}

interface StudentRecord {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  department_id: string | null;
  gpa: number | null;
  year: number | null;
  departments: { name: string | null; code: string | null } | null;
}

interface GradeEntry {
  subject_id: string;
  code: string;
  name: string;
  credits: number;
  category: SubjectCategory;
  teacher_name: string | null;
  score: string;
  initialScore: string;
  revision?: string;
  changed?: boolean;
  max_score: string;
  conduct: string;
  analysis: string;
  existingId?: string;
}

const LEVEL_TABS: { key: string; label: string }[] = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'ปวช.1', label: 'ปวช. 1' },
  { key: 'ปวช.2', label: 'ปวช. 2' },
  { key: 'ปวช.3', label: 'ปวช. 3' },
  { key: 'ปวส.1', label: 'ปวส. 1' },
  { key: 'ปวส.2', label: 'ปวส. 2' },
];

const resolveLevel = (dept?: Department): 'ปวช' | 'ปวส' => {
  const code = (dept?.code || '').toUpperCase();
  const name = dept?.name || '';
  return code.endsWith('-HV') || name.includes('(ปวส.)') ? 'ปวส' : 'ปวช';
};

const cleanDepartmentName = (name: string) => name.replace(/\s*\(ปวส\.\)\s*$/, '').trim();

const gradeBadgeClass = (letter: string): string => {
  if (letter === 'ผ') return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  if (letter === 'มผ') return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30';
  const point = Number(letter);
  if (!Number.isNaN(point)) {
    if (point >= 3.5) return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    if (point >= 2.5) return 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30';
    if (point >= 1) return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30';
    return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30';
  }
  return 'bg-muted text-muted-foreground border-border';
};

const loadGrades = (studentId?: string) => loadPages<GradeRecord>((start, end) => {
  const query = supabase.from('grades').select(
    'id,revision,student_id,subject_id,semester,academic_year,grade_letter,grade_point,score,max_score,credits,conduct,analysis',
    { count: 'exact' }
  );
  if (studentId) query.eq('student_id', studentId);
  return query.order('id').range(start, end);
});

const AdminGrades = () => {
  const access = useStaff();
  const scoped = !hasDuty(access, 'academic');
  const { toast } = useToast();
  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();

  const [classes, setClasses] = useState<{department_id: string; subject_id: string | null; year: number}[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [gradesByStudent, setGradesByStudent] = useState(new Map<string, GradeRow[]>());
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('all');

  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [gradeEntries, setGradeEntries] = useState<GradeEntry[]>([]);
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedSemester, setSelectedSemester] = useState(1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear() + 543);

  useEffect(() => {
    fetchData();
  }, []);

  const subjectById = useMemo(() => new Map(subjects.map((subject) => [subject.id, subject])), [subjects]);

  const fetchData = async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [deptRes, roster, subjectRows, grades, classRes] = await Promise.all([
        supabase.from('departments').select('id, name, code').order('name'),
        loadPages((start, end) => (access.legacy
          ? supabase.from('students').select('id, student_id, first_name, last_name, department_id, year, status, gpa', { count: 'exact' })
          : supabase.rpc('staff_class_roster', {}, { count: 'exact' }))
          .order('student_id').order('id').range(start, end)),
        loadPages((start, end) => supabase.from('subjects').select('*', { count: 'exact' })
          .order('code').order('id').range(start, end)),
        loadGrades(),
        (access.legacy ? supabase.from('schedule_entries').select('*') : supabase.rpc('staff_schedule')),
      ]);

      if (deptRes.error || classRes.error) throw new Error('Unable to load teaching data');
      setClasses(classRes.data.map(normalizeScheduleEntry));

      const deptList = (deptRes.data || []) as Department[];
      setDepartments(deptList);
      const deptById = new Map(deptList.map((dept) => [dept.id, dept]));

      const normalizedSubjects: Subject[] = (subjectRows as SubjectRow[]).map((subject) => ({
        id: subject.id,
        code: subject.code,
        name: subject.name,
        department_id: subject.department_id ?? null,
        credits: Number(subject.credits ?? 3),
        category:
          subject.category === 'additional' || subject.category === 'activity'
            ? (subject.category as SubjectCategory)
            : 'basic',
        teacher_name: subject.teacher_name ?? null,
        year: subject.year ?? null,
      }));
      setSubjects(normalizedSubjects);
      const subjectCreditMap = new Map(normalizedSubjects.map((subject) => [subject.id, subject.credits]));

      const normalizedGrades: GradeRow[] = grades.map((grade) => ({
        id: grade.id,
        revision: grade.revision,
        student_id: grade.student_id,
        subject_id: grade.subject_id,
        semester: grade.semester,
        academic_year: grade.academic_year,
        grade_letter: grade.grade_letter ?? null,
        grade_point: grade.grade_point ?? null,
        score: grade.score ?? null,
        max_score: Number(grade.max_score ?? 100),
        credits:
          grade.credits !== null && grade.credits !== undefined
            ? Number(grade.credits)
            : subjectCreditMap.get(grade.subject_id) ?? 3,
        conduct: grade.conduct ?? null,
        analysis: grade.analysis ?? null,
      }));
      const indexed = new Map<string, GradeRow[]>();
      for (const grade of normalizedGrades) {
        const rows = indexed.get(grade.student_id) ?? [];
        rows.push(grade);
        indexed.set(grade.student_id, rows);
      }
      setGradesByStudent(indexed);

      const mappedStudents: Student[] = (roster as unknown as StudentRecord[]).map((student) => {
        const dept = student.department_id ? deptById.get(student.department_id) : undefined;
        const level = resolveLevel(dept);
        const year = Number(student.year || 1);
        const gpa = scoped ? Number(student.gpa ?? 0) :
          computeGpa(
            (indexed.get(student.id) ?? [])
              .map((grade) => ({
                grade_letter: grade.grade_letter,
                grade_point: grade.grade_point,
                credits: grade.credits,
              }))
          ) ?? 0;
        return {
          id: student.id,
          student_id: student.student_id,
          first_name: student.first_name,
          last_name: student.last_name,
          department_id: student.department_id ?? null,
          department_name: dept?.name || 'ไม่ระบุ',
          department_code: dept?.code || '',
          year,
          gpa,
          level,
          levelKey: `${level}.${year}`,
        };
      });
      setStudents(mappedStudents);
    } catch (error) {
      setLoadFailed(true);
      setStudents([]);
      setGradesByStudent(new Map());
      console.error('Error fetching grade data:', error);
      toast({
        title: 'เกิดข้อผิดพลาด',
        description: 'ไม่สามารถโหลดข้อมูลผลการเรียนได้',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getGpaColor = (gpa: number) => {
    if (gpa >= 3.5) return 'text-emerald-600 dark:text-emerald-400';
    if (gpa >= 3.0) return 'text-sky-600 dark:text-sky-400';
    if (gpa >= 2.5) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const levelCounts = useMemo(() => {
    const counts: Record<string, number> = { all: students.length };
    students.forEach((student) => {
      counts[student.levelKey] = (counts[student.levelKey] || 0) + 1;
    });
    return counts;
  }, [students]);

  const filteredStudents = students.filter((student) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesLevel = selectedLevel === 'all' || student.levelKey === selectedLevel;
    const matchesSearch =
      !query ||
      student.student_id.toLowerCase().includes(query) ||
      `${student.first_name} ${student.last_name}`.toLowerCase().includes(query);
    const matchesDepartment = !filterDepartment || student.department_id === filterDepartment;
    return matchesLevel && matchesSearch && matchesDepartment;
  });

  const termGrades = useMemo(() => {
    const selected = new Map<string, GradeRow[]>();
    for (const [id, rows] of gradesByStudent) {
      const matches = rows.filter(g => g.academic_year === selectedYear && g.semester === selectedSemester);
      if (matches.length) selected.set(id, matches);
    }
    return selected;
  }, [gradesByStudent, selectedYear, selectedSemester]);

  const handleGiveGrade = (student: Student) => {
    setConflict(false);
    setSelectedStudent(student);
    const existing = termGrades.get(student.id) ?? [];

    let candidates = subjects.filter((subject) => subject.department_id === student.department_id);
    if (candidates.length === 0) candidates = [...subjects];

    const yearCandidates = candidates.filter(
      (subject) => subject.year === null || subject.year === undefined || subject.year === student.year
    );
    if (yearCandidates.length > 0) candidates = yearCandidates;

    // Keep any subject that already has a recorded grade even if it is outside the filter
    const candidateIds = new Set(candidates.map((subject) => subject.id));
    existing.forEach((grade) => {
      if (!candidateIds.has(grade.subject_id)) {
        const subject = subjectById.get(grade.subject_id);
        if (subject) {
          candidates = [...candidates, subject];
          candidateIds.add(subject.id);
        }
      }
    });

    if (scoped) {
      candidates = subjects.filter(subject => classes.some(entry => entry.subject_id === subject.id &&
        entry.department_id === student.department_id && entry.year === student.year));
    }
    const sorted = [...candidates].sort((a, b) => a.code.localeCompare(b.code));

    const entries: GradeEntry[] = sorted.map((subject) => {
      const grade = existing.find((row) => row.subject_id === subject.id);
      const scoreText = grade?.score !== null && grade?.score !== undefined ? String(grade.score) : '';
      return {
        subject_id: subject.id,
        code: subject.code,
        name: subject.name,
        credits: subject.credits,
        category: subject.category,
        teacher_name: subject.teacher_name,
        score: scoreText,
        initialScore: scoreText,
        max_score: String(grade?.max_score ?? 100),
        conduct: grade?.conduct !== null && grade?.conduct !== undefined ? String(grade.conduct) : '',
        analysis: grade?.analysis !== null && grade?.analysis !== undefined ? String(grade.analysis) : '',
        existingId: grade?.id,
        revision: grade?.revision,
      };
    });

    setGradeEntries(entries);
    setGradeModalOpen(true);
  };

  const closeGradeModal = () => {
    if (saving) return;
    setGradeModalOpen(false);
    if (conflict) void fetchData();
  };

  const updateEntry = (subjectId: string, patch: Partial<GradeEntry>) => {
    setGradeEntries((prev) =>
      prev.map((entry) => (entry.subject_id === subjectId ? { ...entry, ...patch, changed: true } : entry))
    );
  };

  const entryResult = (entry: GradeEntry): { letter: string; point: number | null } | null => {
    if (entry.score.trim() === '') return null;
    if (isActivityCategory(entry.category)) {
      const letter = scoreToActivityResult(entry.score, entry.max_score);
      return letter ? { letter, point: null } : null;
    }
    const result = scoreToGrade(entry.score, entry.max_score);
    return result ? { letter: result.letter, point: result.point } : null;
  };

  const termSummary = useMemo(() => {
    let credits = 0;
    let points = 0;
    let earned = 0;
    gradeEntries.forEach((entry) => {
      const result = entryResult(entry);
      if (!result) return;
      if (isActivityCategory(entry.category)) return;
      const subjectCredits = Number(entry.credits) || 0;
      if (subjectCredits <= 0) return;
      credits += subjectCredits;
      points += (result.point ?? 0) * subjectCredits;
      if (isPassingGrade(result.letter, result.point)) earned += subjectCredits;
    });
    return {
      credits,
      earned,
      gpa: credits > 0 ? points / credits : 0,
    };
  }, [gradeEntries]);

  const handleSaveGrades = async () => {
    if (!selectedStudent || saving || conflict) return;

    for (const entry of gradeEntries) {
      if (entry.score.trim() === '') continue;
      const score = Number(entry.score);
      const maxScore = Number(entry.max_score) || 100;
      if (Number.isNaN(score) || score < 0 || score > maxScore) {
        toast({
          title: 'คะแนนไม่ถูกต้อง',
          description: `${entry.code}: กรุณากรอกคะแนนระหว่าง 0 ถึง ${maxScore}`,
          variant: 'destructive',
        });
        return;
      }
      if (entry.conduct !== '' && (Number(entry.conduct) < 0 || Number(entry.conduct) > 3)) {
        toast({
          title: 'คะแนนคุณลักษณะไม่ถูกต้อง',
          description: `${entry.code}: กรุณากรอก 0 ถึง 3`,
          variant: 'destructive',
        });
        return;
      }
      if (entry.analysis !== '' && (Number(entry.analysis) < 0 || Number(entry.analysis) > 3)) {
        toast({
          title: 'คะแนนคิดวิเคราะห์ไม่ถูกต้อง',
          description: `${entry.code}: กรุณากรอก 0 ถึง 3`,
          variant: 'destructive',
        });
        return;
      }
    }

    setSaving(true);
    try {
      const changes: Json[] = [];
      for (const entry of gradeEntries) {
        if (!entry.changed) continue;
        const hasScore = entry.score.trim() !== '';

        if (!hasScore) {
          // Only remove a grade the admin deliberately cleared.
          if (entry.existingId && entry.initialScore !== '') {
            changes.push({ id: entry.existingId, revision: entry.revision, subject_id: entry.subject_id, remove: true });
          }
          continue;
        }

        const maxScore = Number(entry.max_score) || 100;
        const result = isActivityCategory(entry.category)
          ? { letter: scoreToActivityResult(entry.score, maxScore) || 'มผ', point: null }
          : scoreToGrade(entry.score, maxScore) || { letter: '0', point: 0 };

        changes.push({
          id: entry.existingId,
          revision: entry.revision,
          subject_id: entry.subject_id,
          score: Number(entry.score),
          max_score: maxScore,
          credits: Number(entry.credits) || 0,
          grade_letter: result.letter,
          grade_point: result.point,
          conduct: entry.conduct === '' ? null : Number(entry.conduct),
          analysis: entry.analysis === '' ? null : Number(entry.analysis),
        });
      }
      if (!changes.length) {
        setGradeModalOpen(false);
        return;
      }
      const { error } = await supabase.rpc('save_grade_changes', {
        p_student: selectedStudent.id, p_year: selectedYear, p_term: selectedSemester, p_changes: changes,
      });
      if (error) throw error;
      toast({
        title: 'บันทึกผลการเรียนสำเร็จ',
        description: `บันทึกคะแนนของ ${selectedStudent.first_name} ${selectedStudent.last_name} เรียบร้อยแล้ว`,
      });
      setGradeModalOpen(false);
      await fetchData();
    } catch (error: unknown) {
      if (['PT409', '23505'].includes((error as { code?: string })?.code ?? '')) {
        setConflict(true);
        return;
      }
      console.error('Error saving grades:', error);
      const message = extractErrorMessage(error);
      const missingColumns = isMissingGradeSchemaError(message);
      toast({
        title: 'เกิดข้อผิดพลาด',
        description: missingColumns
          ? 'ยังไม่ได้รัน migration ระบบเกรด: กรุณารัน supabase/migrations/20261203_grade_system_numeric.sql'
          : message || 'ไม่สามารถบันทึกผลการเรียนได้',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const termGpaFor = (studentId: string) => computeGpa(termGrades.get(studentId) ?? []);

  const buildPab6DataForStudent = (student: Student): Pab6ReportData | null => {
    const termRows = termGrades.get(student.id) ?? [];
    if (termRows.length === 0) return null;

    const toPab6SubjectRow = (grade: GradeRow): Pab6SubjectRow => {
      const subject = subjectById.get(grade.subject_id);
      const credits = Number(grade.credits ?? subject?.credits ?? 3);
      const score = grade.score ?? null;
      const maxScore = Number(grade.max_score ?? 100);
      const derived = isActivityCategory(subject?.category)
        ? { letter: grade.grade_letter || scoreToActivityResult(score, maxScore) || '-', point: null as number | null }
        : {
            letter: grade.grade_letter || scoreToGrade(score, maxScore)?.letter || '-',
            point: grade.grade_point ?? scoreToGrade(score, maxScore)?.point ?? null,
          };
      return {
        code: subject?.code || '-',
        name: subject?.name || '-',
        credits,
        category: (subject?.category as SubjectCategory) || 'basic',
        teacherName: subject?.teacher_name || null,
        score,
        maxScore,
        gradeLetter: derived.letter,
        gradePoint: derived.point,
        conduct: grade.conduct,
        analysis: grade.analysis,
      };
    };

    const reportSubjects = termRows
      .map(toPab6SubjectRow)
      .sort((a, b) => {
        const categoryDiff =
          SUBJECT_CATEGORY_ORDER.indexOf(a.category) - SUBJECT_CATEGORY_ORDER.indexOf(b.category);
        return categoryDiff !== 0 ? categoryDiff : a.code.localeCompare(b.code);
      });

    // Cumulative credits & GPAX across all recorded terms up to the selected term
    const allStudentRows = (gradesByStudent.get(student.id) ?? [])
      .filter(g => g.academic_year < selectedYear ||
        (g.academic_year === selectedYear && g.semester <= selectedSemester))
      .map(toPab6SubjectRow);
    const basicAll = allStudentRows.filter((row) => row.category === 'basic');
    const addAll = allStudentRows.filter((row) => row.category === 'additional');
    const sumReg = (rows: Pab6SubjectRow[]) => rows.reduce((sum, r) => sum + (Number(r.credits) || 0), 0);
    const sumEarn = (rows: Pab6SubjectRow[]) =>
      rows.reduce((sum, r) => sum + (isPassingGrade(r.gradeLetter, r.gradePoint) ? Number(r.credits) || 0 : 0), 0);
    const basicRegistered = sumReg(basicAll);
    const basicEarned = sumEarn(basicAll);
    const additionalRegistered = sumReg(addAll);
    const additionalEarned = sumEarn(addAll);
    const gpax = computeGpa(
      allStudentRows
        .filter((row) => !isActivityCategory(row.category))
        .map((row) => ({ grade_letter: row.gradeLetter, grade_point: row.gradePoint, credits: row.credits }))
    );
    const cumulative: Pab6CumulativeSummary = {
      basicRegistered,
      basicEarned,
      additionalRegistered,
      additionalEarned,
      totalRegistered: basicRegistered + additionalRegistered,
      totalEarned: basicEarned + additionalEarned,
      gpax,
    };

    const classPeers = students
      .filter((peer) => peer.department_id === student.department_id && peer.year === student.year)
      .map((peer) => ({ id: peer.id, gpa: termGpaFor(peer.id) }))
      .filter((peer): peer is { id: string; gpa: number } => peer.gpa !== null)
      .sort((a, b) => b.gpa - a.gpa);
    const classRankIndex = classPeers.findIndex((peer) => peer.id === student.id);
    const classRank = classRankIndex >= 0 ? classRankIndex + 1 : null;

    const levelPeers = students
      .filter((peer) => peer.level === student.level && peer.year === student.year)
      .map((peer) => ({ id: peer.id, gpa: termGpaFor(peer.id) }))
      .filter((peer): peer is { id: string; gpa: number } => peer.gpa !== null)
      .sort((a, b) => b.gpa - a.gpa);
    const levelRankIndex = levelPeers.findIndex((peer) => peer.id === student.id);
    const levelRank = levelRankIndex >= 0 ? levelRankIndex + 1 : null;

    const seatList = students
      .filter((peer) => peer.department_id === student.department_id && peer.year === student.year)
      .sort((a, b) => a.student_id.localeCompare(b.student_id));
    const seatNo = Math.max(1, seatList.findIndex((peer) => peer.id === student.id) + 1);

    const issueDate = new Date().toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    return {
      student: {
        studentId: student.student_id,
        firstName: student.first_name,
        lastName: student.last_name,
        levelLabel: `${student.level}.${student.year}`,
        departmentName: cleanDepartmentName(student.department_name),
        seatNo,
      },
      semester: selectedSemester,
      academicYear: selectedYear,
      subjects: reportSubjects,
      cumulative,
      classRank,
      levelRank,
      issueDate,
    };
  };

  const handlePrintPab6 = (student: Student) => {
    const reportData = buildPab6DataForStudent(student);
    if (!reportData) {
      toast({
        title: 'ยังไม่มีผลการเรียน',
        description: 'กรุณาบันทึกคะแนนก่อนพิมพ์รายงาน ปพ.6',
        variant: 'destructive',
      });
      return;
    }

    openPab6Report({
      ...reportData,
      onPopupBlocked: () =>
        toast({
          title: 'ไม่สามารถเปิดหน้าต่างพิมพ์ได้',
          description: 'กรุณาอนุญาต Pop-up สำหรับรายงาน ปพ.6',
          variant: 'destructive',
        }),
    });
  };

  const roomSelected = !!filterDepartment && selectedLevel !== 'all' && !searchQuery.trim();
  const handlePrintBatchPab6 = () => {
    if (scoped || !roomSelected || !filteredStudents.length) return;
    const reports = filteredStudents
      .map((student) => buildPab6DataForStudent(student))
      .filter((report): report is Pab6ReportData => report !== null);

    if (reports.length === 0) {
      toast({
        title: 'ยังไม่มีผลการเรียนในกลุ่มที่เลือก',
        description: 'กรุณาบันทึกคะแนนก่อนพิมพ์รายงาน ปพ.6 รวม',
        variant: 'destructive',
      });
      return;
    }

    const room = selectedLevel + ' · ' + filteredStudents[0].department_name;
    const skipped = filteredStudents.length - reports.length;
    if (!window.confirm(
      'พิมพ์ ปพ.6 ' + room + ' ภาคเรียน ' + selectedSemester + '/' + selectedYear +
      '\nพิมพ์ ' + reports.length + ' จาก ' + filteredStudents.length + ' คน' +
      (skipped ? '\nข้าม ' + skipped + ' คนที่ยังไม่มีผลการเรียนในภาคนี้' : '') + '\nยืนยันการพิมพ์หรือไม่?'
    )) return;
    openPab6BatchReport(reports, {
      title: `ปพ.6 ${room} รวม ${reports.length} คน - ภาคเรียนที่ ${selectedSemester}/${selectedYear}`,
      onPopupBlocked: () =>
        toast({
          title: 'ไม่สามารถเปิดหน้าต่างพิมพ์ได้',
          description: 'กรุณาอนุญาต Pop-up สำหรับรายงาน ปพ.6',
          variant: 'destructive',
        }),
    });
  };

  const stats = useMemo(() => {
    const withGpa = students.filter((student) => student.gpa > 0);
    return {
      total: students.length,
      withGpa: withGpa.length,
      averageGpa: withGpa.length > 0 ? withGpa.reduce((sum, student) => sum + student.gpa, 0) / withGpa.length : 0,
      excellent: students.filter((student) => student.gpa >= 3.5).length,
    };
  }, [students]);

  const exportRows = filteredStudents.map((student, index) => ({
    no: index + 1,
    student_id: student.student_id,
    fullname: `${student.first_name} ${student.last_name}`,
    department: student.department_name,
    level: `${student.level}.${student.year}`,
    gpa: student.gpa.toFixed(2),
  }));

  const exportColumns = [
    { header: 'ลำดับ', key: 'no' },
    { header: 'รหัสนักศึกษา', key: 'student_id' },
    { header: 'ชื่อ-นามสกุล', key: 'fullname' },
    { header: 'สาขาวิชา', key: 'department' },
    { header: 'ระดับชั้น', key: 'level' },
    { header: 'GPA', key: 'gpa' },
  ];

  if (loadFailed && !loading) {
    return (
      <AdminLayout>
        <div role="alert" className="p-6 text-center space-y-3">
          <p>โหลดข้อมูลผลการเรียนไม่ครบ กรุณาลองใหม่ก่อนบันทึกหรือพิมพ์</p>
          <Button onClick={fetchData}>โหลดใหม่</Button>
        </div>
      </AdminLayout>
    );
  }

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
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <GraduationCap size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight">จัดการผลการเรียน</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {scoped ? 'แสดงเฉพาะวิชาที่ผูกกับตารางสอนของคุณ ร้องขอรายงานฉบับเต็มได้ที่ฝ่ายวิชาการ' : 'บันทึกคะแนนแบบตัวเลข ปวช. 1–3 และ ปวส. 1–2 พร้อมพิมพ์รายงาน ปพ.6'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={scoped || !roomSelected || filteredStudents.length === 0}
            onClick={handlePrintBatchPab6}
            className="gap-2"
          >
            <Printer size={18} />
            พิมพ์ ปพ.6 ทั้งห้อง
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={filteredStudents.length === 0}
            onClick={async () => {
              await exportTableToPdf(exportRows, exportColumns, {
                title: 'รายงานผลการเรียนนักศึกษา (P-BAC)',
                subtitle: `จำนวน ${filteredStudents.length} คน • ภาคเรียนที่ ${selectedSemester}/${selectedYear}`,
                filename: `grades_report_${selectedYear}_term${selectedSemester}`,
              });
              toast({ title: 'Export สำเร็จ', description: 'ดาวน์โหลดไฟล์ PDF เรียบร้อย' });
            }}
            className="gap-2"
          >
            <FileDown size={18} />
            Export PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={filteredStudents.length === 0}
            onClick={() => {
              exportTableToExcel(exportRows, exportColumns, {
                filename: `grades_report_${selectedYear}_term${selectedSemester}`,
                sheetName: 'Grades',
              });
              toast({ title: 'Export สำเร็จ', description: 'ดาวน์โหลดไฟล์ Excel เรียบร้อย' });
            }}
            className="gap-2"
          >
            <FileDown size={18} />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'นักศึกษาทั้งหมด', value: stats.total, sub: 'คนในระบบ', icon: Users },
          { label: 'เกรดเฉลี่ยรวม', value: stats.averageGpa.toFixed(2), sub: 'GPA เฉลี่ยสะสม', icon: TrendingUp },
          { label: 'เกียรตินิยม (≥ 3.50)', value: stats.excellent, sub: 'ผลการเรียนดีเด่น', icon: Award },
          { label: 'มีข้อมูล GPA', value: stats.withGpa, sub: 'บันทึกผลแล้ว', icon: GraduationCap },
        ].map((card) => (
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

      {/* Level tabs + term selection */}
      <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl px-4 py-3 rounded-xl border border-slate-200/80 dark:border-white/10 mb-5 shadow-sm ">
        <div className="flex flex-wrap gap-y-3 gap-x-6 items-center justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {LEVEL_TABS.map((tab) => {
              const active = selectedLevel === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSelectedLevel(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-slate-100/80 dark:bg-white/[0.05] border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-white/10'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`tabular-nums font-semibold ${active ? 'text-primary-foreground/90' : 'text-slate-900 dark:text-white'}`}>
                    {levelCounts[tab.key] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">ภาคเรียน:</span>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(parseInt(e.target.value))}
                className="px-3 py-1.5 text-sm border border-slate-200/80 dark:border-white/10 rounded-lg bg-background/80 dark:bg-slate-950/60 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 "
              >
                <option value={1} className="bg-background text-foreground">ภาคเรียนที่ 1</option>
                <option value={2} className="bg-background text-foreground">ภาคเรียนที่ 2</option>
                <option value={3} className="bg-background text-foreground">ภาคฤดูร้อน</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">ปีการศึกษา:</span>
              <input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="w-24 px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200/80 dark:border-white/10 rounded-lg bg-background/80 dark:bg-slate-950/60 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 "
              />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            placeholder="ค้นหารหัสนักศึกษา หรือชื่อ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200/80 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/25 bg-white/85 dark:bg-slate-900/70 text-foreground placeholder:text-muted-foreground "
          />
        </div>
        <select
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target.value)}
          className="px-4 py-2 text-sm border border-slate-200/80 dark:border-white/10 rounded-lg bg-white/85 dark:bg-slate-900/70 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 "
        >
          <option value="" className="bg-background text-foreground">ทุกสาขา</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id} className="bg-background text-foreground">{dept.name}</option>
          ))}
        </select>
      </div>

      {!scoped && !roomSelected && (
        <p className="mb-3 text-sm text-muted-foreground">
          พิมพ์ ปพ.6 ทั้งห้องได้เมื่อเลือกชั้นปีและสาขา แล้วล้างช่องค้นหา
        </p>
      )}

      {/* Table */}
      <div className="bg-white/85 dark:bg-slate-900/70 backdrop-blur-xl rounded-xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden ">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/90 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">รหัสนักศึกษา</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">ชื่อ-นามสกุล</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">สาขาวิชา</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">ระดับชั้น</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">GPA สะสม</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground">
                    ไม่พบนักศึกษาในระดับชั้นที่เลือก
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const hasTermGrades = termGrades.has(student.id);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="px-4 py-3.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">{student.student_id}</td>
                      <td className="px-4 py-3.5 text-sm font-medium text-slate-800 dark:text-slate-200">{student.first_name} {student.last_name}</td>
                      <td className="px-4 py-3.5 text-sm text-slate-700 dark:text-slate-200">{student.department_name}</td>
                      <td className="px-4 py-3.5 text-center text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                        {student.level}.{student.year}
                      </td>
                      <td className={`px-4 py-3.5 text-center font-mono font-semibold text-sm tabular-nums ${getGpaColor(student.gpa)}`}>
                        {student.gpa.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleGiveGrade(student)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-primary text-slate-700 hover:text-primary-foreground dark:bg-white/[0.06] dark:hover:bg-primary dark:text-slate-200 border border-slate-200/80 dark:border-white/15 transition-colors"
                          >
                            <Star size={14} />
                            บันทึกเกรด
                          </button>
                          <button
                            onClick={() => handlePrintPab6(student)}
                            disabled={scoped || !hasTermGrades}
                            title={hasTermGrades ? 'พิมพ์รายงานผลการเรียน ปพ.6' : 'ยังไม่มีผลการเรียนในภาคเรียนนี้'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/70 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <Printer size={14} />
                            ปพ.6
                          </button>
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

      {/* Grade Modal */}
      <Dialog open={gradeModalOpen} onOpenChange={open => { if (!open) closeGradeModal(); }}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Star className="text-primary" size={20} />
              ให้เกรด: {selectedStudent?.first_name} {selectedStudent?.last_name}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {/* Student Info */}
            <div className="bg-muted/50 rounded-lg p-4 mb-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">รหัสนักศึกษา:</span>
                  <span className="ml-2 font-medium">{selectedStudent?.student_id}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">สาขาวิชา:</span>
                  <span className="ml-2 font-medium">{selectedStudent?.department_name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">ระดับชั้น:</span>
                  <span className="ml-2 font-medium">{selectedStudent?.level}.{selectedStudent?.year}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">ภาคเรียน:</span>
                  <span className="ml-2 font-medium">{selectedSemester}/{selectedYear}</span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3 mb-4 text-xs text-foreground">
              <BookOpen size={16} className="mt-0.5 shrink-0 text-primary" />
              <span>
                กรอก <strong>คะแนนเป็นตัวเลข</strong> (0–100) ระบบจะคำนวณเกรดให้อัตโนมัติตามเกณฑ์
                80 = 4.0, 75 = 3.5, 70 = 3.0, 65 = 2.5, 60 = 2.0, 55 = 1.5, 50 = 1.0
                {gradeEntries.some((entry) => isActivityCategory(entry.category)) && ' • วิชากิจกรรมใช้ ผ / มผ'}
              </span>
            </div>

            {conflict && (
              <div role="alert" className="mb-4 rounded-lg border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                <strong>ข้อมูลเกรดเปลี่ยนไป ยังไม่ได้บันทึกทั้งชุด</strong>
                <p>ค่าที่กรอกยังอยู่ ตรวจประวัติแต่ละวิชาก่อนโหลดใหม่ การโหลดใหม่จะล้างค่าที่กรอก</p>
                <Button type="button" className="mt-2" onClick={closeGradeModal}>ล้างร่างและโหลดข้อมูลล่าสุด</Button>
              </div>
            )}
            {/* Subjects Table */}
            {gradeEntries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground ">
                <p>ยังไม่มีวิชาที่เปิดสอนสำหรับสาขา/ชั้นปีนี้</p>
                <p className="text-sm">กรุณาเพิ่มวิชาในหน้า "จัดการรายวิชา" ก่อน</p>
              </div>
            ) : (
              <div className="border border-border rounded-lg overflow-x-auto mb-4">
                <table className="w-full min-w-[780px]">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left px-3 py-2.5 text-sm font-medium">รหัสวิชา</th>
                      <th className="text-left px-3 py-2.5 text-sm font-medium">ชื่อวิชา</th>
                      <th className="text-center px-3 py-2.5 text-sm font-medium">หน่วยกิต</th>
                      <th className="text-center px-3 py-2.5 text-sm font-medium">คะแนน (เต็ม 100)</th>
                      <th className="text-center px-3 py-2.5 text-sm font-medium">เกรด</th>
                      <th className="text-center px-3 py-2.5 text-sm font-medium">คุณลักษณะ</th>
                      <th className="text-center px-3 py-2.5 text-sm font-medium">คิดวิเคราะห์</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gradeEntries.map((entry) => {
                      const result = entryResult(entry);
                      return (
                        <tr key={entry.subject_id} className="border-t border-border">
                          <td className="px-3 py-2.5 text-sm font-mono whitespace-nowrap">{entry.code}</td>
                          <td className="px-3 py-2.5 text-sm">
                            <div className="flex flex-col">
                              <span>{entry.name}</span>
                              <span className="text-[11px] text-muted-foreground">
                                {SUBJECT_CATEGORY_LABELS[entry.category]}
                                {entry.teacher_name ? ` • ${entry.teacher_name}` : ''}
                              </span>
                              {selectedStudent && <AcademicHistory kind="grades" student={selectedStudent.id}
                                scope={entry.subject_id} label={selectedStudent.student_id + ' · ' + entry.name}
                                year={selectedYear} term={selectedSemester} />}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-sm text-center tabular-nums">
                            {isActivityCategory(entry.category) ? '-' : Number(entry.credits).toFixed(1)}
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="number"
                              min={0}
                              max={Number(entry.max_score) || 100}
                              step="0.01"
                              value={entry.score}
                              onChange={(e) => updateEntry(entry.subject_id, { score: e.target.value })}
                              placeholder="0-100"
                              className="w-24 mx-auto block px-2 py-1.5 border border-border rounded-lg text-sm text-center tabular-nums bg-background focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            {result ? (
                              <span className={`inline-flex items-center justify-center min-w-10 px-2 py-0.5 rounded-full border text-xs font-bold ${gradeBadgeClass(result.letter)}`}>
                                {result.letter}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="number"
                              min={0}
                              max={3}
                              step={1}
                              value={entry.conduct}
                              onChange={(e) => updateEntry(entry.subject_id, { conduct: e.target.value })}
                              placeholder="-"
                              className="w-14 mx-auto block px-1.5 py-1.5 border border-border rounded-lg text-sm text-center tabular-nums bg-background focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="number"
                              min={0}
                              max={3}
                              step={1}
                              value={entry.analysis}
                              onChange={(e) => updateEntry(entry.subject_id, { analysis: e.target.value })}
                              placeholder="-"
                              className="w-14 mx-auto block px-1.5 py-1.5 border border-border rounded-lg text-sm text-center tabular-nums bg-background focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Calculated summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
                <div className="text-xs text-muted-foreground">หน่วยกิตที่บันทึก</div>
                <div className="text-xl font-bold text-primary tabular-nums">{termSummary.credits.toFixed(1)}</div>
              </div>
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                <div className="text-xs text-muted-foreground">หน่วยกิตที่ได้</div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{termSummary.earned.toFixed(1)}</div>
              </div>
              <div className="bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 rounded-lg p-3">
                <div className="text-xs text-muted-foreground">GPA ภาคเรียนนี้</div>
                <div className="text-xl font-bold text-foreground tabular-nums">{termSummary.gpa.toFixed(2)}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-end">
              <button
                onClick={closeGradeModal}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSaveGrades}
                disabled={saving || conflict || gradeEntries.length === 0}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 font-medium text-sm inline-flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    กำลังบันทึก...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    บันทึกผลการเรียน
                  </>
                )}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminGrades;
