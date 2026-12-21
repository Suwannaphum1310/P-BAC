import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, BookOpen, TrendingUp, CheckCircle, Newspaper, Clock, ArrowRight, KeyRound, Eye, EyeOff, FileText } from 'lucide-react';
import TimeOfDayPill, {
  TimeOfDayBadgeIcon,
  TimeOfDayBannerBackdrop,
  getTimeOfDayInfo,
} from '@/components/TimeOfDayPill';
import { studentAuthService } from '@/services/studentAuthService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import StudentLayout from '@/components/StudentLayout';
import { Link, useNavigate } from 'react-router-dom';
import MediaDisplay from '@/components/MediaDisplay';
import { parseNewsMedia } from '@/utils/mediaUtils';
import { parseNewsCategory } from '@/utils/categoryUtils';
import { normalizeScheduleEntry } from '@/services/scheduleService';
import { computeGpa, formatGpa } from '@/utils/gradeUtils';

interface ScheduleEntry {
  id: string;
  day_of_week: string;
  period_start: number;
  period_span: number;
  subject_name: string | null;
  room_name: string | null;
  teacher_name: string | null;
}

interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  department_id: string | null;
  year: number;
  gpa: number | null;
  status: string;
}

interface GradeRow {
  grade_letter: string | null;
  grade_point: number | null;
  semester: number;
  academic_year: number;
}

const StudentDashboard = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [student, setStudent] = useState<Student | null>(null);
  const [todaySchedule, setTodaySchedule] = useState<ScheduleEntry[]>([]);
  const [attendanceStats, setAttendanceStats] = useState({ present: 0, late: 0, absent: 0, total: 0 });
  const [gradeRows, setGradeRows] = useState<GradeRow[]>([]);
  const [latestNews, setLatestNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const dayMapping: { [key: number]: string } = {
    0: 'อาทิตย์',
    1: 'จันทร์',
    2: 'อังคาร',
    3: 'พุธ',
    4: 'พฤหัสบดี',
    5: 'ศุกร์',
    6: 'เสาร์',
  };

  const periodTimes: { [key: number]: { start: string; end: string } } = {
    1: { start: '08:30', end: '09:20' },
    2: { start: '09:20', end: '10:10' },
    3: { start: '10:20', end: '11:10' },
    4: { start: '11:10', end: '12:00' },
    5: { start: '13:00', end: '13:50' },
    6: { start: '13:50', end: '14:40' },
    7: { start: '14:50', end: '15:40' },
    8: { start: '15:40', end: '16:30' },
  };

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchData();
  }, [user, profile]);

  const fetchData = async () => {
    if (!user) return;

    try {
      // Find student record via studentAuthService (handles student_id, id, or email)
      const studentData = await studentAuthService.getCurrentStudent(user);

      if (studentData) {
        setStudent(studentData);

        // Fetch schedule for student's department & year
        if (studentData.department_id) {
          const today = dayMapping[new Date().getDay()];
          const studentYear = studentData.year || 1;
          const { data: schedule } = await supabase
            .from('schedule_entries')
            .select('*')
            .eq('department_id', studentData.department_id)
            .order('period_start');

          const normalized = (schedule || []).map(normalizeScheduleEntry);
          setTodaySchedule(normalized.filter(s => s.day_of_week === today && (s.year || 1) === studentYear));
        }

        // Fetch real grades — the student's GPA is derived from these rows only
        const { data: gradeRowsData } = await supabase
          .from('grades')
          .select('grade_letter, grade_point, credits, semester, academic_year')
          .eq('student_id', studentData.id)
          .order('academic_year', { ascending: true })
          .order('semester', { ascending: true });

        setGradeRows(gradeRowsData || []);

        // Fetch attendance stats
        const { data: attendance } = await supabase
          .from('attendance')
          .select('status')
          .eq('student_id', studentData.id);

        if (attendance) {
          const stats = {
            present: attendance.filter(a => a.status === 'present').length,
            late: attendance.filter(a => a.status === 'late').length,
            absent: attendance.filter(a => a.status === 'absent').length,
            total: attendance.length,
          };
          setAttendanceStats(stats);
        }

        // Fetch latest news
        const { data: news } = await supabase
          .from('news')
          .select('id, title, content, image_url, category, created_at')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(3);

        setLatestNews(news || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    if (!passwordForm.oldPassword) {
      setPasswordError('กรุณากรอกรหัสผ่านปัจจุบัน');
      return;
    }
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 4) {
      setPasswordError('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    const currentStudentId = student?.student_id || user?.user_metadata?.student_id;
    if (!currentStudentId) {
      setPasswordError('ไม่พบข้อมูลรหัสนักศึกษา');
      return;
    }

    setIsSubmittingPassword(true);
    try {
      const res = await studentAuthService.changePassword(
        currentStudentId,
        passwordForm.oldPassword,
        passwordForm.newPassword
      );
      if (!res.success) {
        setPasswordError(res.error || 'เปลี่ยนรหัสผ่านไม่สำเร็จ');
        return;
      }

      toast({
        title: "เปลี่ยนรหัสผ่านสำเร็จ",
        description: "ระบบกำลังนำท่านออกจากระบบ กรุณาเข้าสู่ระบบใหม่ด้วยรหัสผ่านใหม่",
      });
      setPasswordModalOpen(false);
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });

      // Immediate logout as requested by the user:
      // "เปลี่ยนรหัสแล้วออกจากระบบทันที่"
      setTimeout(async () => {
        studentAuthService.logout();
        if (signOut) {
          try {
            await signOut();
          } catch (e) {
            console.warn('signOut error:', e);
          }
        }
        navigate(`/student-login?studentId=${encodeURIComponent(currentStudentId)}&changed=true`, { replace: true });
      }, 1000);
    } catch (err: any) {
      setPasswordError(err.message || 'เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน');
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  const attendancePercentage = attendanceStats.total > 0
    ? Math.round(((attendanceStats.present + attendanceStats.late) / attendanceStats.total) * 100)
    : 0;

  // Find current or next class
  const getCurrentOrNextClass = () => {
    const now = currentTime;
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;

    for (const entry of todaySchedule) {
      const period = periodTimes[entry.period_start];
      if (!period) continue;

      // Check if currently in this class
      if (currentTimeStr >= period.start && currentTimeStr < period.end) {
        return { entry, status: 'current', remaining: getMinutesUntil(period.end) };
      }
      // Check if this is the next class
      if (currentTimeStr < period.start) {
        return { entry, status: 'next', remaining: getMinutesUntil(period.start) };
      }
    }
    return null;
  };

  const getMinutesUntil = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const target = new Date();
    target.setHours(hours, minutes, 0, 0);
    const diff = Math.round((target.getTime() - currentTime.getTime()) / 60000);
    return Math.max(0, diff);
  };

  const currentOrNext = getCurrentOrNextClass();

  // Circular progress component
  const CircularProgress = ({ percentage, size = 120, strokeWidth = 10 }: { percentage: number; size?: number; strokeWidth?: number }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percentage / 100) * circumference;
    const color = percentage >= 80 ? '#22c55e' : percentage >= 60 ? '#f59e0b' : '#ef4444';

    return (
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-muted/30"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold">{percentage}%</span>
          <span className="text-xs text-muted-foreground">เข้าเรียน</span>
        </div>
      </div>
    );
  };

  // GPA computed from recorded grades (0.00 for students without grades yet)
  const currentGpa = computeGpa(gradeRows);
  const semesterGpaSeries = (() => {
    const grouped = new Map<string, { academic_year: number; semester: number; rows: GradeRow[] }>();
    gradeRows.forEach((row) => {
      const key = `${row.academic_year}-${row.semester}`;
      const entry = grouped.get(key) || { academic_year: row.academic_year, semester: row.semester, rows: [] };
      entry.rows.push(row);
      grouped.set(key, entry);
    });
    return Array.from(grouped.values())
      .sort((a, b) => a.academic_year - b.academic_year || a.semester - b.semester)
      .map((entry) => ({ label: `ภาค ${entry.semester}/${entry.academic_year + 543}`, gpa: computeGpa(entry.rows) }))
      .filter((entry): entry is { label: string; gpa: number } => entry.gpa !== null);
  })();
  const gpaDelta = semesterGpaSeries.length >= 2
    ? semesterGpaSeries[semesterGpaSeries.length - 1].gpa - semesterGpaSeries[semesterGpaSeries.length - 2].gpa
    : null;

  const stats = [
    { icon: Calendar, label: 'คาบเรียนวันนี้', value: todaySchedule.length.toString(), gradient: 'from-blue-500 to-blue-600' },
    { icon: TrendingUp, label: 'เกรดเฉลี่ย', value: formatGpa(currentGpa), gradient: 'from-emerald-500 to-emerald-600' },
    { icon: CheckCircle, label: 'อัตราเข้าเรียน', value: `${attendancePercentage}%`, gradient: 'from-purple-500 to-purple-600' },
    { icon: BookOpen, label: 'ชั้นปี', value: `ปี ${student?.year || '-'}`, gradient: 'from-orange-500 to-orange-600' },
  ];

  if (loading) {
    return (
      <StudentLayout title="แดชบอร์ดนักศึกษา">
        <div className="flex items-center justify-center h-64">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </StudentLayout>
    );
  }

  const timeInfo = getTimeOfDayInfo(currentTime);

  return (
    <StudentLayout title="แดชบอร์ดนักศึกษา">
      {/* Welcome Banner — Glassmorphism Style (Same as Teacher/Admin) */}
      <div className="relative overflow-hidden rounded-3xl mb-8 border border-slate-200/80 dark:border-white/10 shadow-lg shadow-slate-200/50 dark:shadow-none bg-white/50 dark:bg-slate-950/45 backdrop-blur-2xl ">
        {/* Background: Frosted glass in light mode, sleek dark mesh in dark mode */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-white/20 to-white/30 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-950/30 backdrop-blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,21,56,0.12),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(139,21,56,0.25),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.1),transparent_60%)]" />
        {/* Time-of-day animated atmosphere in the banner background */}
        <TimeOfDayBannerBackdrop date={currentTime} variant="adaptive" />
        {/* Noise texture */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJhIiB4PSIwIiB5PSIwIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii43NSIgc3RpdGNoVGlsZXM9InN0aXRjaCIgdHlwZT0iZnJhY3RhbE5vaXNlIi8+PC9maWx0ZXI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbHRlcj0idXJsKCNhKSIgb3BhY2l0eT0iMC4wNSIvPjwvc3ZnPg==')]" />

        <div className="relative z-10 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 dark:bg-white/[0.06] border border-primary/25 dark:border-white/[0.08] mb-4 backdrop-blur-md shadow-xs">
                <TimeOfDayBadgeIcon period={timeInfo.period} size={14} />
                <span className="text-primary dark:text-white/75 text-xs font-semibold">{timeInfo.greeting}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white mb-1.5 tracking-tight font-prompt">
                {student ? `${student.first_name} ${student.last_name}` : profile?.full_name || 'นักศึกษา'}
              </h2>
              <p className="text-slate-600 dark:text-white/45 text-sm">
                {student ? `รหัสนักศึกษา: ${student.student_id}` : 'ยินดีต้อนรับเข้าสู่ระบบ'}
              </p>
            </div>

            <div className="flex flex-col items-start md:items-end gap-3">
              <div className="pl-3">
                <TimeOfDayPill date={currentTime} variant="adaptive" />
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Real-time Clock */}
                <div className="bg-white/90 dark:bg-white/[0.06] backdrop-blur-xl border border-slate-300/80 dark:border-white/[0.08] rounded-2xl px-5 py-3 shadow-md shadow-slate-200/50 dark:shadow-none ring-1 ring-slate-900/5 ">
                  <div className="flex items-center gap-2.5">
                    <Clock size={16} className="text-primary/70 dark:text-white/30" />
                    <span className="text-xl font-mono font-bold text-slate-800 dark:text-white tracking-wider">
                      {currentTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-white/35 mt-1 text-right">
                    {dayMapping[currentTime.getDay()]}ที่ {currentTime.getDate()} {currentTime.toLocaleDateString('th-TH', { month: 'short', year: 'numeric' })}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setPasswordError('');
                    setPasswordModalOpen(true);
                  }}
                  className="flex items-center gap-2 bg-white/90 dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/[0.12] backdrop-blur-xl rounded-2xl px-4 py-3 transition-all border border-slate-300/80 dark:border-white/[0.08] text-slate-700 dark:text-white/90 text-sm font-medium shadow-sm dark:shadow-none cursor-pointer"
                >
                  <KeyRound size={16} className="text-primary dark:text-white/70" />
                  <span>เปลี่ยนรหัสผ่าน</span>
                </button>

                <Link
                  to="/student/documents"
                  className="flex items-center gap-2 bg-white/90 dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/[0.12] backdrop-blur-xl rounded-2xl px-4 py-3 transition-all border border-slate-300/80 dark:border-white/[0.08] text-slate-700 dark:text-white/90 text-sm font-medium shadow-sm dark:shadow-none"
                >
                  <FileText size={16} className="text-primary dark:text-white/70" />
                  <span>เอกสารและคู่มือ</span>
                </Link>

                <Link
                  to="/profile"
                  className="hidden md:flex items-center gap-2 bg-primary/10 dark:bg-white/[0.08] hover:bg-primary/20 dark:hover:bg-white/[0.14] backdrop-blur-xl rounded-2xl px-4 py-3 transition-all border border-primary/20 dark:border-white/[0.1] text-primary dark:text-white text-sm font-medium"
                >
                  <span>ดูโปรไฟล์</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>

          {/* Current/Next Class Banner */}
          {currentOrNext && (
            <div className="relative z-10 mt-6 bg-white/85 dark:bg-white/[0.05] backdrop-blur-md rounded-2xl p-4 border border-slate-200/90 dark:border-white/10 ">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${currentOrNext.status === 'current' ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`} />
                  <div>
                    <p className="text-xs text-slate-500 dark:text-white/60">
                      {currentOrNext.status === 'current' ? 'กำลังเรียน' : 'คาบถัดไป'}
                    </p>
                    <p className="font-semibold text-lg text-slate-800 dark:text-white">{currentOrNext.entry.subject_name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 dark:text-white/60">
                    {currentOrNext.status === 'current' ? 'เหลืออีก' : 'เริ่มในอีก'}
                  </p>
                  <p className="font-bold text-xl text-primary dark:text-white">{currentOrNext.remaining} นาที</p>
                </div>
                <div className="bg-slate-100/90 dark:bg-white/[0.08] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 ">
                  <p className="text-[11px] text-slate-500 dark:text-white/60">ห้องเรียน</p>
                  <p className="font-medium text-slate-800 dark:text-white">{currentOrNext.entry.room_name || '-'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="group bg-card rounded-xl p-5 shadow-sm border border-border/50 hover:shadow-lg hover:border-primary/30 hover:-translate-y-1 transition-all duration-300 "
          >
            <div className="flex items-center gap-4">
              <div className={`bg-gradient-to-br ${stat.gradient} w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform`}>
                <stat.icon size={22} />
              </div>
              <div>
                <p className="text-muted-foreground text-xs md:text-sm">{stat.label}</p>
                <p className="text-xl md:text-2xl font-bold">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Official Academic Profile Block */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Student Digital Badge */}
        <div className="bg-card rounded-2xl p-6 shadow-sm border border-border/50 relative overflow-hidden flex flex-col justify-between min-h-[220px] ">
          {/* Card Accent */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full pointer-events-none" />
          
          <div>
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] sm:text-xs font-bold tracking-wider text-secondary uppercase bg-secondary/10 px-2.5 py-1 rounded-full border border-secondary/20">
                P-BAC Student Card
              </span>
              <span className="text-[10px] sm:text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                {student?.status === 'active' || student?.status === 'กำลังศึกษา' ? 'กำลังศึกษา' : 'ปกติ'}
              </span>
            </div>
            <h3 className="text-xl font-bold text-foreground">
              {student ? `${student.first_name} ${student.last_name}` : 'ชื่อ-นามสกุล นักศึกษา'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">รหัสประจำตัว: {student?.student_id || '-'}</p>
          </div>

          <div className="pt-4 border-t border-border/50 mt-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">ระดับชั้น</p>
              <p className="text-sm font-semibold text-foreground">ปวช. ชั้นปีที่ {student?.year || 1}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">สาขาวิชา</p>
              <p className="text-sm font-semibold text-primary">
                {(() => {
                  const d = student?.department_id;
                  const s = student?.student_id || user?.user_metadata?.student_id || '';
                  if (d === '143dff07-a427-400f-b223-ecf6ffd2bd0d' || d === 'automotive') return 'ช่างยนต์';
                  if (d === '35d72ebc-12a2-4788-8765-5d394a937c85' || d === 'electronics') return 'อิเล็กทรอนิกส์';
                  if (d === 'f7ee4cdb-2162-435c-af2a-2336d36d6dd9' || d === 'digital-business' || d === 'DBT') return 'เทคโนโลยีธุรกิจดิจิทัล';
                  if (d === 'f52ce2e4-0214-4e6a-8787-444a94a06fdc' || d === 'healthcare' || d === 'HSM') return 'การจัดการงานบริการสถานพยาบาล';
                  if (d === '08112e4b-653e-43d0-bf16-d124cd2bb672' || d === 'accounting' || d === 'ACCT') return 'การบัญชี';
                  const u = s.toUpperCase();
                  if (u.startsWith('DBT') || u.startsWith('DIGB')) return 'เทคโนโลยีธุรกิจดิจิทัล';
                  if (u.startsWith('AUTO')) return 'ช่างยนต์';
                  if (u.startsWith('ELEC')) return 'อิเล็กทรอนิกส์';
                  if (u.startsWith('HSM') || u.startsWith('HEAL')) return 'การจัดการงานบริการสถานพยาบาล';
                  if (u.startsWith('ACCT')) return 'การบัญชี';
                  return 'เทคโนโลยีธุรกิจดิจิทัล';
                })()}
              </p>
            </div>
          </div>
        </div>

        {/* Academic Details (Advisor & Registrations) */}
        <div className="lg:col-span-2 bg-card rounded-2xl p-6 shadow-sm border border-border/50 ">
          <h3 className="text-lg font-bold mb-5 flex items-center gap-2 border-b border-border/40 pb-3 text-foreground">
            <BookOpen size={18} className="text-primary" />
            ข้อมูลการเรียนและงานทะเบียน
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm text-foreground">
            <div className="flex justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground">ระดับการศึกษา:</span>
              <span className="font-semibold">ปวช. (ประกาศนียบัตรวิชาชีพ)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground">อาจารย์ที่ปรึกษา:</span>
              <span className="font-semibold text-primary">-</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground">ภาคเรียนปัจจุบัน:</span>
              <span className="font-semibold">ภาคเรียนที่ 1 ปีการศึกษา 2568</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground">สถานภาพนักศึกษา:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">ปกติ (ลงทะเบียนครบถ้วน)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground">วันเข้าศึกษา:</span>
              <span className="font-semibold">16 พฤษภาคม 2568</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border/40 last:border-0">
              <span className="text-muted-foreground">สิทธิ์การกู้เรียน (กยศ.):</span>
              <span className="font-semibold">กู้เรียนปกติ</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="bg-card rounded-xl p-6 shadow-sm border border-border/50 ">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Calendar size={20} className="text-primary" />
              ตารางเรียนวันนี้
            </h3>
            <span className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
              {dayMapping[new Date().getDay()]}
            </span>
          </div>

          {todaySchedule.length > 0 ? (
            <div className="space-y-3">
              {todaySchedule.map((entry) => {
                const period = periodTimes[entry.period_start];
                const isCurrent = currentOrNext?.entry.id === entry.id && currentOrNext.status === 'current';
                const isNext = currentOrNext?.entry.id === entry.id && currentOrNext.status === 'next';

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between p-4 rounded-lg transition-all ${isCurrent
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-500 shadow-md'
                      : isNext
                        ? 'bg-amber-50 dark:bg-amber-950/30 border border-amber-400'
                        : 'bg-muted hover:bg-muted/80'
                      }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center min-w-[60px]">
                        <span className={`text-sm font-medium ${isCurrent ? 'text-emerald-700 dark:text-emerald-400' : isNext ? 'text-amber-700 dark:text-amber-400' : ''}`}>
                          คาบ {entry.period_start}
                        </span>
                        <p className="text-xs text-muted-foreground">
                          {period ? `${period.start}-${period.end}` : '-'}
                        </p>
                      </div>
                      <div>
                        <p className={`font-medium ${isCurrent ? 'text-emerald-700 dark:text-emerald-400' : isNext ? 'text-amber-700 dark:text-amber-400' : ''}`}>
                          {entry.subject_name || '-'}
                        </p>
                        <p className="text-sm text-muted-foreground">{entry.teacher_name || '-'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isCurrent && (
                        <span className="text-xs bg-emerald-500 text-white px-2 py-1 rounded-full animate-pulse">
                          กำลังเรียน
                        </span>
                      )}
                      {isNext && (
                        <span className="text-xs bg-amber-500 text-white px-2 py-1 rounded-full">
                          ถัดไป
                        </span>
                      )}
                      <span className="text-sm bg-primary/10 text-primary px-3 py-1 rounded-full">
                        {entry.room_name || '-'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 ">
              <Calendar size={48} className="mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground">ไม่มีคาบเรียนวันนี้</p>
              <p className="text-sm text-muted-foreground/70 mt-1">พักผ่อนให้เต็มที่นะครับ</p>
            </div>
          )}
        </div>

        {/* Attendance Summary with Circular Progress */}
        <div className="bg-card rounded-xl p-6 shadow-sm border border-border/50 ">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CheckCircle size={20} className="text-primary" />
            สรุปการเข้าเรียน
          </h3>

          <div className="flex flex-col md:flex-row items-center gap-6">
            {/* Circular Progress */}
            <div className="flex-shrink-0">
              <CircularProgress percentage={attendancePercentage} />
            </div>

            {/* Stats Breakdown */}
            <div className="flex-1 space-y-3 w-full">
              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-green-700 dark:text-green-400">เข้าเรียน</span>
                </div>
                <span className="font-bold text-green-700 dark:text-green-400">{attendanceStats.present} ครั้ง</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <span className="text-amber-700 dark:text-amber-400">มาสาย</span>
                </div>
                <span className="font-bold text-amber-700 dark:text-amber-400">{attendanceStats.late} ครั้ง</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="text-red-700 dark:text-red-400">ขาดเรียน</span>
                </div>
                <span className="font-bold text-red-700 dark:text-red-400">{attendanceStats.absent} ครั้ง</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mini Calendar & GPA Trend Row */}
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        {/* Mini Calendar Widget */}
        <div className="bg-card rounded-xl p-6 shadow-sm border border-border/50 ">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-primary" />
            ปฏิทิน
          </h3>
          <div className="space-y-4">
            {/* Month Header */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span className="font-bold text-lg">
                {calendarMonth.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}
              </span>
              <button
                onClick={() => setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((day, i) => (
                <div key={i} className={`text-xs font-medium py-2 ${i === 0 || i === 6 ? 'text-red-500' : 'text-muted-foreground'}`}>
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
              {(() => {
                const year = calendarMonth.getFullYear();
                const month = calendarMonth.getMonth();
                const firstDay = new Date(year, month, 1).getDay();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const today = currentTime.getDate();
                const isCurrentMonth = calendarMonth.getMonth() === currentTime.getMonth() && calendarMonth.getFullYear() === currentTime.getFullYear();
                const days = [];

                // Empty cells before first day
                for (let i = 0; i < firstDay; i++) {
                  days.push(<div key={`empty-${i}`} className="h-8" />);
                }

                // Days of month
                for (let day = 1; day <= daysInMonth; day++) {
                  const isToday = day === today;
                  const isWeekend = (firstDay + day - 1) % 7 === 0 || (firstDay + day - 1) % 7 === 6;
                  days.push(
                    <button
                      key={day}
                      className={`h-8 w-8 mx-auto rounded-full flex items-center justify-center text-sm transition-all ${isCurrentMonth && isToday
                        ? 'bg-primary text-white font-bold shadow-lg'
                        : isWeekend
                          ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'
                          : 'hover:bg-muted'
                        }`}
                    >
                      {day}
                    </button>
                  );
                }

                return days;
              })()}
            </div>

            {/* Quick Events */}
            <div className="pt-4 border-t border-border/50 space-y-2">
              <p className="text-xs text-muted-foreground font-medium">กิจกรรมที่กำลังจะมาถึง</p>
              <div className="flex items-center gap-2 p-2 bg-primary/10 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-sm">สอบกลางภาค - 20 ม.ค.</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-amber-500/10 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-sm">ส่งรายงาน - 25 ม.ค.</span>
              </div>
            </div>
          </div>
        </div>

        {/* GPA Trend Chart */}
        <div className="bg-card rounded-xl p-6 shadow-sm border border-border/50 ">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-primary" />
            พัฒนาการ GPA
          </h3>
          <div className="space-y-4">
            {/* Current GPA Display */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-xl">
              <div>
                <p className="text-sm text-muted-foreground">GPA ปัจจุบัน</p>
                <p className="text-3xl font-bold text-primary">{formatGpa(currentGpa)}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {currentGpa === null ? 'ยังไม่มีผลการเรียน (เกรดเริ่มต้น 0.00)' : 'คำนวณจากผลการเรียนที่ประกาศแล้ว'}
                </p>
              </div>
            </div>

            {/* GPA by semester — real rows from the grades table */}
            {semesterGpaSeries.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground font-medium">GPA รายภาค</p>
                {semesterGpaSeries.map((item, index) => {
                  const barColors = ['bg-blue-500', 'bg-emerald-500', 'bg-primary', 'bg-purple-500'];
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span>{item.label}</span>
                        <span className="font-bold">{item.gpa.toFixed(2)}</span>
                      </div>
                      <div className="h-3 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full ${barColors[index % barColors.length]} rounded-full transition-all duration-1000`}
                          style={{ width: `${(item.gpa / 4) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-muted/50 text-sm text-muted-foreground">
                ยังไม่มีผลการเรียน — GPA เริ่มต้น 0.00 และจะแสดงเมื่ออาจารย์บันทึกผลการเรียนแล้ว
              </div>
            )}

            {/* Trend Indicator — only when at least two semesters have grades */}
            {gpaDelta !== null && (
              <div className={`flex items-center gap-2 p-3 rounded-lg ${gpaDelta > 0 ? 'bg-emerald-50 dark:bg-emerald-950/30' : gpaDelta < 0 ? 'bg-amber-50 dark:bg-amber-950/30' : 'bg-muted/50'}`}>
                <TrendingUp size={18} className={gpaDelta > 0 ? 'text-emerald-600' : gpaDelta < 0 ? 'text-amber-600' : 'text-muted-foreground'} />
                <span className="text-sm">
                  {gpaDelta > 0 ? (
                    <>GPA เพิ่มขึ้น <span className="font-bold">+{gpaDelta.toFixed(2)}</span> จากภาคก่อน</>
                  ) : gpaDelta < 0 ? (
                    <>GPA ลดลง <span className="font-bold">{gpaDelta.toFixed(2)}</span> จากภาคก่อน</>
                  ) : (
                    <>GPA คงที่จากภาคก่อน</>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Latest News */}
      {latestNews.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Newspaper size={20} className="text-primary" />
              ข่าวประกาศล่าสุด
            </h3>
            <Link to="/news" className="text-sm text-primary hover:underline flex items-center gap-1">
              ดูทั้งหมด <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {latestNews.map((news) => {
              const parsed = parseNewsMedia(news.image_url);
              const parsedCat = parseNewsCategory(news.category, news.title, news.content);
              return (
                <div
                  key={news.id}
                  className="group bg-card rounded-xl overflow-hidden shadow-sm border border-border/50 hover:shadow-lg hover:border-primary/30 transition-all duration-300 flex flex-col "
                >
                  {parsed.coverUrl && (
                    <MediaDisplay
                      src={parsed.coverUrl}
                      alt={news.title}
                      mode="card"
                      gallery={parsed.gallery}
                      aspectRatioClass="h-40"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col">
                    <span className="text-[10px] font-medium px-2 py-0.5 bg-primary/10 text-primary rounded-full mb-2 inline-block w-fit">
                      {parsedCat.mainCategory}
                    </span>
                    <h4 className="font-bold text-sm mb-1 line-clamp-1 group-hover:text-primary transition-colors">{news.title}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">{news.content}</p>
                    <p className="text-[10px] text-muted-foreground mt-auto">
                      {new Date(news.created_at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Change Password Dialog */}
      <Dialog open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary font-prompt">
              <KeyRound className="w-5 h-5 text-primary" />
              เปลี่ยนรหัสผ่านเข้าสู่ระบบ
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/60 rounded-xl p-3 text-xs text-blue-800 dark:text-blue-200 space-y-1">
              <div><strong>รหัสนักศึกษา:</strong> {student?.student_id || user?.user_metadata?.student_id}</div>
              <div>กรุณาระบุรหัสผ่านปัจจุบัน และกำหนดรหัสผ่านใหม่ที่ต้องการ</div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-200">
              <span className="font-semibold">ข้อควรทราบ:</span> เพื่อความปลอดภัย เมื่อเปลี่ยนรหัสผ่านสำเร็จ ระบบจะนำท่านออกจากระบบทันที เพื่อให้ท่านเข้าสู่ระบบใหม่ด้วยรหัสผ่านใหม่
            </div>

            <div className="space-y-3">
              <div>
                <Label htmlFor="old-pass" className="flex items-center justify-between text-xs font-semibold">
                  <span>รหัสผ่านเดิม หรือ ข้อมูลยืนยันตัวตน</span>
                  <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400">ใช้อีเมล หรือ เลขบัตร ปชช. แทนได้</span>
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="old-pass"
                    type={showOldPass ? 'text' : 'password'}
                    value={passwordForm.oldPassword}
                    onChange={(e) => setPasswordForm(p => ({ ...p, oldPassword: e.target.value }))}
                    placeholder="รหัสผ่านปัจจุบัน หรือ อีเมล หรือ เลขบัตร ปชช. 13 หลัก"
                    className="pr-10 "
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPass(!showOldPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title={showOldPass ? "ซ่อนข้อความ" : "แสดงข้อความ"}
                  >
                    {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <div className="text-[11px] text-muted-foreground mt-1.5 flex items-start gap-1">
                  <span className="text-amber-600 dark:text-amber-400 font-bold shrink-0">จำรหัสเดิมไม่ได้?</span>
                  <span>สามารถกรอก <strong>อีเมลที่ลงทะเบียน</strong> หรือ <strong>เลขบัตรประชาชน 13 หลัก</strong> เพื่อยืนยันตัวตนแทนได้</span>
                </div>
              </div>

              <div>
                <Label htmlFor="new-pass">รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)</Label>
                <div className="relative mt-1">
                  <Input
                    id="new-pass"
                    type={showNewPass ? 'text' : 'password'}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))}
                    placeholder="ระบุรหัสผ่านใหม่"
                    className="pr-10 "
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="confirm-pass">ยืนยันรหัสผ่านใหม่</Label>
                <Input
                  id="confirm-pass"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง"
                  className="mt-1 "
                />
              </div>
            </div>

            {passwordError && (
              <p className="text-xs text-red-600 font-medium">{passwordError}</p>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setPasswordModalOpen(false);
                  setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
                  setPasswordError('');
                }}
                className="flex-1"
              >
                ยกเลิก
              </Button>
              <Button
                onClick={handleChangePassword}
                disabled={isSubmittingPassword}
                className="flex-1 bg-primary hover:bg-primary/90 text-white font-medium"
              >
                {isSubmittingPassword ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </StudentLayout>
  );
};

export default StudentDashboard;
