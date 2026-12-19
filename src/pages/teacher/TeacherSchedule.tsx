import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Calendar,
  Loader2,
  FileDown,
  FileSpreadsheet,
  Plus,
  Clock,
  Layers,
  User,
  Info,
} from 'lucide-react';
import TeacherLayout from '@/components/TeacherLayout';
import { Button } from '@/components/ui/button';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import {
  ScheduleEntry,
  Department,
  Teacher,
  TimeSlotConfig,
  getScheduleTimeSlots,
  onTimeSlotsChanged,
  fetchAndEnsureDepartments,
  isTeacherMatch,
  DAYS_OF_WEEK,
  clampYearForDepartment,
  getYearOptionsForDepartment,
  normalizeScheduleEntry,
} from '@/services/scheduleService';
import { ScheduleSubjectCard } from '@/components/schedule/ScheduleSubjectCard';
import { ScheduleEntryModal } from '@/components/schedule/ScheduleEntryModal';
import { ScheduleTimeSlotsModal } from '@/components/schedule/ScheduleTimeSlotsModal';
import { toast } from 'sonner';

const TeacherSchedule = () => {
  const { profile } = useAuth();
  const { exportTableToPdf } = usePdfExport();
  const { exportTableToExcel } = useExcelExport();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [allSchedule, setAllSchedule] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // View Mode: 'my_schedule' or 'by_department'
  const [viewMode, setViewMode] = useState<'my_schedule' | 'by_department'>('my_schedule');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>('');

  const [timeSlots, setTimeSlots] = useState<TimeSlotConfig[]>(getScheduleTimeSlots());

  // Modals
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [timeSlotsModalOpen, setTimeSlotsModalOpen] = useState(false);
  const [activeEntry, setActiveEntry] = useState<Partial<ScheduleEntry> | null>(null);

  // Period times sync
  useEffect(() => {
    const unsub = onTimeSlotsChanged(slots => setTimeSlots(slots));
    return unsub;
  }, []);

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  // Realtime Supabase listener
  useEffect(() => {
    const channel = supabase
      .channel('teacher-schedule-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'schedule_entries',
        },
        () => {
          fetchScheduleOnly();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchInitialData = async () => {
    try {
      const [deptData, teachersRes, scheduleRes] = await Promise.all([
        fetchAndEnsureDepartments(),
        supabase.from('teachers').select('id, name, department_id, email').order('name'),
        supabase.from('schedule_entries').select('*').order('period_start'),
      ]);

      if (deptData) {
        setDepartments(deptData);
        if (deptData.length > 0) setSelectedDeptId(deptData[0].id);
      }

      if (teachersRes.data) {
        setTeachers(teachersRes.data);
      }

      if (scheduleRes.data) {
        setAllSchedule(((scheduleRes.data as ScheduleEntry[]) || []).map(normalizeScheduleEntry));
      }

      // Default selected teacher name based on login profile
      const myName = profile?.full_name || profile?.email?.split('@')[0] || 'อาจารย์ผู้สอน';
      setSelectedTeacherName(myName);
    } catch (err) {
      console.error('Error in TeacherSchedule init:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchScheduleOnly = async () => {
    try {
      const { data, error } = await supabase
        .from('schedule_entries')
        .select('*')
        .order('period_start');

      if (!error && data) {
        setAllSchedule(((data as ScheduleEntry[]) || []).map(normalizeScheduleEntry));
      }
    } catch (err) {
      console.error('Error refetching schedule:', err);
    }
  };

  const selectedDept = departments.find(d => d.id === selectedDeptId);
  const yearOptions = getYearOptionsForDepartment(selectedDept);
  const activeYear = clampYearForDepartment(selectedYear, selectedDept);

  useEffect(() => {
    if (selectedYear !== activeYear) {
      setSelectedYear(activeYear);
    }
  }, [activeYear, selectedYear]);

  // Filter schedule based on current view mode
  const currentSchedule = allSchedule.filter(entry => {
    if (viewMode === 'my_schedule') {
      return isTeacherMatch(entry.teacher_name, selectedTeacherName);
    }
    return entry.department_id === selectedDeptId && (entry.year || 1) === activeYear;
  });

  const getDepartmentName = (deptId: string) => {
    return departments.find(d => d.id === deptId)?.name || '-';
  };

  const getScheduleForDayAndPeriod = (day: string, period: number): ScheduleEntry | null => {
    return currentSchedule.find(s => s.day_of_week === day && s.period_start === period) || null;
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

  const handleOpenAddModal = (day?: string, period?: number) => {
    setActiveEntry({
      department_id: selectedDeptId || (departments[0]?.id || ''),
      year: activeYear,
      day_of_week: day || 'จันทร์',
      period_start: period || 1,
      period_span: 1,
      teacher_name: selectedTeacherName || profile?.full_name || '',
      subject_name: '',
      room_name: '',
    });
    setEntryModalOpen(true);
  };

  const handleOpenEditModal = (entry: ScheduleEntry) => {
    setActiveEntry(entry);
    setEntryModalOpen(true);
  };

  const buildScheduleExportRows = () => {
    return timeSlots.map(slot => {
      const row: Record<string, string> = {
        period: `${slot.label} (${slot.time})`,
      };
      DAYS_OF_WEEK.forEach((day, idx) => {
        if (slot.period === 'lunch') {
          row[`d${idx}`] = 'พักเที่ยง';
        } else {
          const periodNum = typeof slot.period === 'number' ? slot.period : -1;
          const entry = getScheduleForDayAndPeriod(day, periodNum);
          row[`d${idx}`] = entry
            ? `${entry.subject_name || '-'} (${getDepartmentName(entry.department_id)}${entry.room_name ? `, ห้อง ${entry.room_name}` : ''
            })`
            : '-';
        }
      });
      return row;
    });
  };

  const scheduleExportColumns = [
    { header: 'คาบ/เวลา', key: 'period' },
    ...DAYS_OF_WEEK.map((day, idx) => ({ header: `วัน${day}`, key: `d${idx}` })),
  ];

  const handleExportPdf = async () => {
    const subtitle =
      viewMode === 'my_schedule'
        ? `อาจารย์ผู้สอน: ${selectedTeacherName} (${currentSchedule.length} คาบ)`
        : `สาขาวิชา: ${getDepartmentName(selectedDeptId)} (${currentSchedule.length} คาบ)`;

    await exportTableToPdf(buildScheduleExportRows(), scheduleExportColumns, {
      title: 'ตารางสอนและตารางเรียนวิทยาลัย P-BAC',
      subtitle,
      filename: `teacher_schedule_${viewMode}`,
      orientation: 'landscape',
    });
    toast.success('ดาวน์โหลด PDF ตารางสอนเรียบร้อยแล้ว');
  };

  const handleExportExcel = () => {
    exportTableToExcel(buildScheduleExportRows(), scheduleExportColumns, {
      sheetName: 'ตารางสอน',
      filename: `teacher_schedule_${viewMode}`,
    });
    toast.success('ดาวน์โหลด Excel ตารางสอนเรียบร้อยแล้ว');
  };

  if (loading) {
    return (
      <TeacherLayout title="ตารางสอน">
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <Loader2 className="w-10 h-10 animate-spin text-emerald-600 mb-3" />
          <p className="text-xs text-muted-foreground">กำลังโหลดตารางสอน...</p>
        </div>
      </TeacherLayout>
    );
  }

  return (
    <TeacherLayout title="ตารางสอน">
      {/* ═══════════ HEADER BANNER — Frosted Glass with Controls ═══════════ */}
      <div className="relative overflow-hidden rounded-3xl mb-6 border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-200/40 dark:shadow-2xl dark:shadow-black/40 bg-white/50 dark:bg-slate-950/45 backdrop-blur-2xl p-6 md:p-8 ">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 mb-3 text-xs font-semibold backdrop-blur-md">
              <Calendar size={13} />
              <span>ระบบตารางสอนอาจารย์</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1.5 tracking-tight">
              {viewMode === 'my_schedule'
                ? `ตารางสอน: ${selectedTeacherName}`
                : `ตารางเรียน: ${getDepartmentName(selectedDeptId)}`}
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground">
              ซิงค์ข้อมูลเรียลไทม์กับนักศึกษาและผู้ดูแลระบบ แก้ไข เพิ่ม หรือลบตารางเรียนได้ทันที
            </p>

            {/* View Mode Switcher Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="p-1 rounded-xl bg-white/70 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 flex items-center gap-1 shadow-xs ">
                <button
                  type="button"
                  onClick={() => setViewMode('my_schedule')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'my_schedule'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-white/70 hover:bg-white/60 dark:hover:bg-white/10'
                    }`}
                >
                  ตารางสอนของฉัน
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('by_department')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'by_department'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-white/70 hover:bg-white/60 dark:hover:bg-white/10'
                    }`}
                >
                  ดูตามสาขาวิชา
                </button>
              </div>

              {/* Teacher Selector when in my_schedule mode */}
              {viewMode === 'my_schedule' ? (
                <div className="flex items-center gap-1.5">
                  <User size={13} className="text-muted-foreground" />
                  <select
                    value={selectedTeacherName}
                    onChange={e => setSelectedTeacherName(e.target.value)}
                    className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-slate-200/80 dark:border-white/15 text-foreground shadow-xs focus:ring-2 focus:ring-emerald-500/20 focus:outline-none "
                  >
                    {teachers.map(t => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                /* Department & Year Selector when in by_department mode */
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Layers size={13} className="text-muted-foreground" />
                    <select
                      value={selectedDeptId}
                      onChange={e => setSelectedDeptId(e.target.value)}
                      className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/[0.08] border border-slate-200/80 dark:border-white/15 text-foreground shadow-xs focus:ring-2 focus:ring-emerald-500/20 focus:outline-none "
                    >
                      <optgroup label="ระดับ ปวช. (ประกาศนียบัตรวิชาชีพ • 3 ปี)">
                        {departments
                          .filter(d => !d.code.includes('-HV'))
                          .map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.code})
                            </option>
                          ))}
                      </optgroup>
                      <optgroup label="ระดับ ปวส. (ประกาศนียบัตรวิชาชีพชั้นสูง • 2 ปี)">
                        {departments
                          .filter(d => d.code.includes('-HV'))
                          .map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.code})
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 ">
                    {yearOptions.map(yr => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setSelectedYear(yr)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          activeYear === yr
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        ปี {yr}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => handleOpenAddModal()}
              className="gap-1.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md cursor-pointer"
            >
              <Plus size={15} />
              เพิ่มตารางเรียน/สอน
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setTimeSlotsModalOpen(true)}
              className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            >
              <Clock size={15} className="text-emerald-600" />
              เวลาคาบเรียน
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportPdf}
              className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            >
              <FileDown size={15} />
              PDF
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            >
              <FileSpreadsheet size={15} className="text-emerald-600" />
              Excel
            </Button>
          </div>
        </div>
      </div>

      {/* ═══════════ SCHEDULE TABLE MATRIX ═══════════ */}
      <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl shadow-xl shadow-slate-200/40 dark:shadow-2xl dark:shadow-black/40 border border-slate-200/80 dark:border-white/10 overflow-hidden mb-6 ">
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
                return (
                  <tr
                    key={day}
                    className="border-b border-slate-200/70 dark:border-white/10 last:border-0 hover:bg-white/30 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Day Column */}
                    <td className="px-3 py-4 text-center border-r border-slate-200/70 dark:border-white/10 font-bold text-xs whitespace-nowrap bg-slate-100/40 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300">
                      <div className="flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200">
                        <span>วัน{day}</span>
                      </div>
                    </td>

                    {/* Periods */}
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
                            <ScheduleSubjectCard
                              entry={entry}
                              editable={true}
                              showYearBadge={viewMode === 'my_schedule'}
                              onClick={() => handleOpenEditModal(entry)}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenAddModal(day, periodNum)}
                              className="w-full min-h-[96px] flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/70 dark:border-white/10 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:bg-emerald-500/[0.04] dark:hover:bg-emerald-500/[0.06] transition-all group cursor-pointer"
                              title={`คลิกเพื่อเพิ่มวิชา วัน${day} คาบที่ ${periodNum}`}
                            >
                              <Plus size={16} className="text-slate-400 group-hover:text-emerald-600 transition-colors" />
                              <span className="text-xs text-slate-400/80 group-hover:text-emerald-600 transition-colors mt-1 font-medium">
                                + เพิ่มวิชา
                              </span>
                            </button>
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

      {/* ═══════════ SUMMARY BENTO CARDS ═══════════ */}
      <div className="p-5 bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm ">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm text-foreground">สรุปภาพรวมตารางสอน</h3>
          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Info size={13} className="text-emerald-600" />
            ข้อมูลเชื่อมโยงตรงกับห้องเรียนจริง
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-3.5 bg-white/70 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/10 rounded-2xl ">
            <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{currentSchedule.length}</p>
            <p className="text-xs text-muted-foreground mt-0.5">คาบสอนทั้งหมด</p>
          </div>
          <div className="text-center p-3.5 bg-white/70 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/10 rounded-2xl ">
            <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
              {new Set(currentSchedule.map(s => s.subject_name).filter(Boolean)).size}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">วิชาที่สอน</p>
          </div>
          <div className="text-center p-3.5 bg-white/70 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/10 rounded-2xl ">
            <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
              {new Set(currentSchedule.map(s => s.department_id).filter(Boolean)).size}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">สาขาที่สอน</p>
          </div>
          <div className="text-center p-3.5 bg-white/70 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/10 rounded-2xl ">
            <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {new Set(currentSchedule.map(s => s.day_of_week).filter(Boolean)).size}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">วันที่สอน</p>
          </div>
        </div>
      </div>

      {/* ═══════════ MODALS ═══════════ */}
      <ScheduleEntryModal
        open={entryModalOpen}
        onOpenChange={setEntryModalOpen}
        entry={activeEntry}
        departments={departments}
        defaultDepartmentId={selectedDeptId}
        defaultYear={activeYear}
        onSaved={fetchScheduleOnly}
      />

      <ScheduleTimeSlotsModal
        open={timeSlotsModalOpen}
        onOpenChange={setTimeSlotsModalOpen}
        onSaved={slots => setTimeSlots(slots)}
      />
    </TeacherLayout>
  );
};

export default TeacherSchedule;
