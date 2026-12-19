import { useState, useEffect } from 'react';
import { studentAuthService } from '@/services/studentAuthService';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, Loader2, Clock, BookOpen, User, Download, FileSpreadsheet, Layers } from 'lucide-react';
import StudentLayout from '@/components/StudentLayout';
import TimeOfDayPill, { TimeOfDayBannerBackdrop } from '@/components/TimeOfDayPill';
import { exportScheduleToPDF } from '@/utils/exportPDF';
import { useExcelExport } from '@/hooks/useExcelExport';
import {
  ScheduleEntry,
  Department,
  TimeSlotConfig,
  getScheduleTimeSlots,
  onTimeSlotsChanged,
  fetchAndEnsureDepartments,
  DAYS_OF_WEEK,
  clampYearForDepartment,
  getYearOptionsForDepartment,
  normalizeScheduleEntry,
} from '@/services/scheduleService';
import { ScheduleSubjectCard } from '@/components/schedule/ScheduleSubjectCard';
import { toast } from 'sonner';

const StudentSchedule = () => {
  const { user } = useAuth();
  const { exportTableToExcel } = useExcelExport();
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timeSlots, setTimeSlots] = useState<TimeSlotConfig[]>(getScheduleTimeSlots());

  const dayMapping: { [key: number]: string } = {
    0: 'อาทิตย์',
    1: 'จันทร์',
    2: 'อังคาร',
    3: 'พุธ',
    4: 'พฤหัสบดี',
    5: 'ศุกร์',
    6: 'เสาร์',
  };

  // Real-time clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync configured period times
  useEffect(() => {
    const unsub = onTimeSlotsChanged(slots => setTimeSlots(slots));
    return unsub;
  }, []);

  // Fetch student info and all departments
  useEffect(() => {
    let isMounted = true;

    const initData = async () => {
      try {
        const [studentData, deptData] = await Promise.all([
          user ? studentAuthService.getCurrentStudent(user) : null,
          fetchAndEnsureDepartments(),
        ]);

        if (!isMounted) return;

        if (deptData) {
          setDepartments(deptData);
        }

        const deptId = studentData?.department_id || (deptData && deptData[0]?.id) || '';
        const matchedDept = deptData?.find(d => d.id === deptId);
        setSelectedDeptId(deptId);
        setSelectedYear(clampYearForDepartment(studentData?.year || 1, matchedDept));
      } catch (err) {
        console.error('Error initializing student schedule:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initData();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Fetch schedule whenever selectedDeptId changes + setup Supabase Realtime sync
  useEffect(() => {
    if (!selectedDeptId) return;

    fetchSchedule(selectedDeptId);

    // Setup Supabase Realtime listener to sync schedule instantly with Admin & Teacher
    const channel = supabase
      .channel(`student-schedule-${selectedDeptId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'schedule_entries',
        },
        () => {
          fetchSchedule(selectedDeptId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDeptId]);

  const fetchSchedule = async (deptId: string) => {
    try {
      const { data, error } = await supabase
        .from('schedule_entries')
        .select('*')
        .eq('department_id', deptId)
        .order('period_start');

      if (error) throw error;
      setSchedule(((data as ScheduleEntry[]) || []).map(normalizeScheduleEntry));
    } catch (err) {
      console.error('Error fetching student schedule:', err);
    }
  };

  const currentDept = departments.find(d => d.id === selectedDeptId);
  const yearOptions = getYearOptionsForDepartment(currentDept);
  const activeYear = clampYearForDepartment(selectedYear, currentDept);

  useEffect(() => {
    if (selectedYear !== activeYear) {
      setSelectedYear(activeYear);
    }
  }, [activeYear, selectedYear]);

  const yearFilteredSchedule = schedule.filter(s => (s.year || 1) === activeYear);

  const getScheduleForDayAndPeriod = (day: string, period: number): ScheduleEntry | null => {
    return yearFilteredSchedule.find(s => s.day_of_week === day && s.period_start === period) || null;
  };

  const shouldSkipCell = (day: string, periodIndex: number): boolean => {
    for (let i = 0; i < periodIndex; i++) {
      const entry = getScheduleForDayAndPeriod(day, i + 1);
      if (entry?.period_span && entry.period_span > 1) {
        if (i + entry.period_span > periodIndex) {
          return true;
        }
      }
    }
    return false;
  };

  const getTodayDay = () => {
    const dayNum = currentTime.getDay();
    const mapping: { [key: number]: string } = {
      1: 'จันทร์',
      2: 'อังคาร',
      3: 'พุธ',
      4: 'พฤหัสบดี',
      5: 'ศุกร์',
    };
    return mapping[dayNum] || null;
  };

  const todayDay = getTodayDay();

  if (loading) {
    return (
      <StudentLayout title="ตารางเรียน">
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
          <p className="text-xs text-muted-foreground">กำลังโหลดข้อมูลตารางเรียน...</p>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout title="ตารางเรียน">
      {/* ═══════════ HEADER BANNER — Frosted Glass with Real-time Lighting ═══════════ */}
      <div className="relative overflow-hidden rounded-3xl mb-6 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-2xl dark:shadow-black/40 bg-white/50 dark:bg-slate-950/45 backdrop-blur-2xl ">
        <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-white/20 to-white/30 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-950/30 backdrop-blur-2xl" />
        <TimeOfDayBannerBackdrop date={currentTime} variant="adaptive" />

        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 dark:bg-white/[0.08] border border-primary/20 dark:border-white/10 mb-3 backdrop-blur-md shadow-xs">
              <Calendar size={13} className="text-primary dark:text-white/80" />
              <span className="text-primary dark:text-white/80 text-xs font-semibold">ตารางเรียนนักศึกษา</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-white mb-1.5 tracking-tight">
              {currentDept?.name || 'สาขาวิชา'} — ปี {activeYear}
            </h1>
            <p className="text-slate-600 dark:text-white/50 text-xs md:text-sm">
              ภาคเรียนที่ 1 ปีการศึกษา 2568 • ข้อมูลซิงค์อัตโนมัติแบบเรียลไทม์
            </p>

            {/* Department & Year Quick Switcher */}
            {departments.length > 0 && (
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600 dark:text-white/60 flex items-center gap-1 font-medium">
                    <Layers size={13} />
                    เลือกสาขา:
                  </span>
                  <select
                    value={selectedDeptId}
                    onChange={e => setSelectedDeptId(e.target.value)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-slate-200/80 dark:border-white/15 text-slate-800 dark:text-white shadow-xs focus:ring-2 focus:ring-primary/20 focus:outline-none "
                  >
                    <optgroup label="ระดับ ปวช. (ประกาศนียบัตรวิชาชีพ • 3 ปี)">
                      {departments
                        .filter(d => !d.code.includes('-HV'))
                        .map(d => (
                          <option key={d.id} value={d.id} className="text-slate-900 dark:text-slate-900">
                            {d.name} ({d.code})
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="ระดับ ปวส. (ประกาศนียบัตรวิชาชีพชั้นสูง • 2 ปี)">
                      {departments
                        .filter(d => d.code.includes('-HV'))
                        .map(d => (
                          <option key={d.id} value={d.id} className="text-slate-900 dark:text-slate-900">
                            {d.name} ({d.code})
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-slate-200/80 dark:border-white/15 ">
                  {yearOptions.map(yr => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setSelectedYear(yr)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        activeYear === yr
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-slate-600 dark:text-white/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      ปี {yr}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col items-start md:items-end gap-3">
            <div className="pl-3">
              <TimeOfDayPill date={currentTime} variant="adaptive" />
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Real-time Clock */}
              <div className="bg-white/60 dark:bg-slate-900/40 backdrop-blur-xl border border-slate-200/70 dark:border-white/10 rounded-2xl px-5 py-3 shadow-md shadow-slate-200/40 dark:shadow-none ring-1 ring-slate-900/5 ">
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

              {/* PDF & Excel Downloads */}
              <button
                type="button"
                onClick={async () => {
                  await exportScheduleToPDF('schedule-table', `${currentDept?.name || 'student'} (ปี ${activeYear})`);
                  toast.success('ดาวน์โหลดไฟล์ PDF ตารางเรียนเรียบร้อยแล้ว');
                }}
                className="bg-white/70 dark:bg-white/[0.08] backdrop-blur-md rounded-2xl px-4 py-3 hover:bg-white dark:hover:bg-white/[0.15] transition-all cursor-pointer border border-slate-200/80 dark:border-white/15 text-slate-700 dark:text-white shadow-xs"
              >
                <Download size={17} className="mx-auto mb-1 text-primary dark:text-rose-400" />
                <p className="text-xs font-semibold">ดาวน์โหลด PDF</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportTableToExcel(
                    yearFilteredSchedule.map(entry => ({
                      day: entry.day_of_week,
                      period: `คาบ ${entry.period_start}${entry.period_span > 1 ? `-${entry.period_start + entry.period_span - 1}` : ''}`,
                      subject: entry.subject_name || '-',
                      room: entry.room_name || '-',
                      teacher: entry.teacher_name || '-',
                    })),
                    [
                      { header: 'วัน', key: 'day' },
                      { header: 'คาบเรียน', key: 'period' },
                      { header: 'รายวิชา', key: 'subject' },
                      { header: 'ห้องเรียน', key: 'room' },
                      { header: 'อาจารย์ผู้สอน', key: 'teacher' },
                    ],
                    {
                      filename: `ตารางเรียน_${currentDept?.name || 'student'}_ปี_${activeYear}`,
                      sheetName: 'Schedule',
                    }
                  );
                  toast.success('ดาวน์โหลดไฟล์ Excel ตารางเรียนเรียบร้อยแล้ว');
                }}
                className="bg-white/70 dark:bg-white/[0.08] backdrop-blur-md rounded-2xl px-4 py-3 hover:bg-white dark:hover:bg-white/[0.15] transition-all cursor-pointer border border-slate-200/80 dark:border-white/15 text-slate-700 dark:text-white shadow-xs"
              >
                <FileSpreadsheet size={17} className="mx-auto mb-1 text-emerald-600 dark:text-emerald-400" />
                <p className="text-xs font-semibold">ดาวน์โหลด Excel</p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════ STATS SUMMARY CARDS — Translucent Bento Style ═══════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-sm text-center hover:shadow-md hover:-translate-y-0.5 transition-all ">
          <div className="w-10 h-10 bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 rounded-xl flex items-center justify-center mx-auto mb-2 text-emerald-600 dark:text-emerald-400">
            <BookOpen size={19} />
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">{yearFilteredSchedule.length}</p>
          <p className="text-xs text-slate-500 dark:text-white/50 font-medium">คาบเรียน/สัปดาห์</p>
        </div>

        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-sm text-center hover:shadow-md hover:-translate-y-0.5 transition-all ">
          <div className="w-10 h-10 bg-blue-500/15 dark:bg-blue-500/20 border border-blue-500/30 rounded-xl flex items-center justify-center mx-auto mb-2 text-blue-600 dark:text-blue-400">
            <Calendar size={19} />
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {new Set(yearFilteredSchedule.map(s => s.subject_name).filter(Boolean)).size}
          </p>
          <p className="text-xs text-slate-500 dark:text-white/50 font-medium">วิชาที่เรียน</p>
        </div>

        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-sm text-center hover:shadow-md hover:-translate-y-0.5 transition-all ">
          <div className="w-10 h-10 bg-purple-500/15 dark:bg-purple-500/20 border border-purple-500/30 rounded-xl flex items-center justify-center mx-auto mb-2 text-purple-600 dark:text-purple-400">
            <User size={19} />
          </div>
          <p className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">
            {new Set(yearFilteredSchedule.map(s => s.teacher_name).filter(Boolean)).size}
          </p>
          <p className="text-xs text-slate-500 dark:text-white/50 font-medium">อาจารย์ผู้สอน</p>
        </div>
      </div>

      {/* ═══════════ SCHEDULE TABLE — Luxury Frosted Glass Matrix ═══════════ */}
      <div
        id="schedule-table"
        className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl shadow-xl shadow-slate-200/40 dark:shadow-2xl dark:shadow-black/40 border border-slate-200/80 dark:border-white/10 overflow-hidden "
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] border-collapse">
            <thead>
              <tr className="bg-slate-100/60 dark:bg-white/[0.04] border-b border-slate-200/80 dark:border-white/10">
                <th className="text-center px-4 py-3.5 text-xs font-bold text-slate-700 dark:text-slate-200 border-r border-slate-200/70 dark:border-white/10 w-28">
                  วัน / คาบ
                </th>
                {timeSlots.map((slot, idx) => {
                  const isLunch = slot.period === 'lunch';
                  return (
                    <th
                      key={idx}
                      className={`text-center px-2 py-3 border-r border-slate-200/70 dark:border-white/10 ${isLunch
                        ? 'bg-slate-100/50 dark:bg-white/[0.02] w-24'
                        : 'min-w-[150px] w-36 md:w-40'
                        }`}
                    >
                      <div className="font-bold text-xs text-slate-800 dark:text-white">
                        {slot.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-white/45 font-mono mt-0.5">
                        {slot.time}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {DAYS_OF_WEEK.map(day => {
                const isToday = day === todayDay;

                return (
                  <tr
                    key={day}
                    className={`border-b border-slate-200/70 dark:border-white/10 last:border-0 transition-colors ${isToday ? 'bg-primary/[0.04] dark:bg-primary/[0.08]' : ''
                      }`}
                  >
                    {/* Day Column */}
                    <td
                      className={`px-3 py-4 text-center border-r border-slate-200/70 dark:border-white/10 font-bold text-xs whitespace-nowrap ${isToday
                        ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-white'
                        : 'bg-slate-100/40 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300'
                        }`}
                    >
                      <div className="flex items-center justify-center font-bold text-xs">
                        <span>วัน{day}</span>
                      </div>
                      {isToday && (
                        <span className="inline-block mt-1 text-[9px] bg-primary text-white font-semibold px-2 py-0.5 rounded-full shadow-2xs">
                          วันนี้
                        </span>
                      )}
                    </td>

                    {/* Periods Columns */}
                    {timeSlots.map((slot, slotIdx) => {
                      if (slot.period === 'lunch') {
                        return (
                          <td
                            key={slotIdx}
                            className="text-center py-4 bg-slate-100/40 dark:bg-white/[0.02] border-r border-slate-200/70 dark:border-white/10"
                          >
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                              พักเที่ยง
                            </span>
                          </td>
                        );
                      }

                      const periodNum = typeof slot.period === 'number' ? slot.period : -1;
                      const arrayIndex = periodNum <= 5 ? periodNum - 1 : periodNum - 2;

                      if (arrayIndex === -1) return null;
                      if (shouldSkipCell(day, arrayIndex)) return null;

                      const entry = getScheduleForDayAndPeriod(day, periodNum);
                      const colspan = entry?.period_span || 1;

                      return (
                        <td
                          key={slotIdx}
                          colSpan={colspan}
                          className="p-1.5 border-r border-slate-200/70 dark:border-white/10 align-middle"
                        >
                          {entry ? (
                            <ScheduleSubjectCard entry={entry} />
                          ) : (
                            <div className="min-h-[96px] flex items-center justify-center rounded-2xl border border-dashed border-slate-200/60 dark:border-white/[0.04] hover:bg-white/40 dark:hover:bg-white/[0.02] transition-colors ">
                              <span className="text-xs text-slate-400/50 dark:text-white/20">-</span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </StudentLayout>
  );
};

export default StudentSchedule;
