import { useState, useEffect, useRef } from 'react';
import AdminLayout from '@/components/AdminLayout';
import {
  Calendar,
  Loader2,
  FileDown,
  GraduationCap,
  Award,
  ChevronDown,
  Clock,
  Plus,
  Layers,
  FileSpreadsheet,
  Info,
  Edit3,
  History,
  Trash2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { usePdfExport } from '@/hooks/usePdfExport';
import { useExcelExport } from '@/hooks/useExcelExport';
import {
  ScheduleEntry,
  Department,
  TimeSlotConfig,
  getScheduleTimeSlots,
  onTimeSlotsChanged,
  fetchAndEnsureDepartments,
  DAYS_OF_WEEK,
  getScheduleDays,
  onDaysChanged,
  getScheduleHeaderTitle,
  getScheduleTrash,
  getScheduleVersions,
  onScheduleTrashChanged,
  onScheduleVersionsChanged,
  clampYearForDepartment,
  getYearOptionsForDepartment,
  isHvsDepartment,
  normalizeScheduleEntry,
} from '@/services/scheduleService';
import { ScheduleSubjectCard } from '@/components/schedule/ScheduleSubjectCard';
import { ScheduleEntryModal } from '@/components/schedule/ScheduleEntryModal';
import { ScheduleTimeSlotsModal } from '@/components/schedule/ScheduleTimeSlotsModal';
import { ScheduleHeaderEditorModal } from '@/components/schedule/ScheduleHeaderEditorModal';
import { ScheduleAddRowModal } from '@/components/schedule/ScheduleAddRowModal';
import { ScheduleVersionsModal } from '@/components/schedule/ScheduleVersionsModal';
import { ScheduleTrashModal } from '@/components/schedule/ScheduleTrashModal';
import { ScheduleClearConfirmModal } from '@/components/schedule/ScheduleClearConfirmModal';

const AdminSchedule = () => {
  const { exportScheduleToPdf } = usePdfExport();
  const { exportScheduleToExcel } = useExcelExport();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [activeTerm, setActiveTerm] = useState<number>();
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear() + 543);
  const [semester, setSemester] = useState(1);
  useEffect(() => {
    void supabase.rpc('active_schedule_term').then(({ data, error }) => {
      if (!error && data !== null) {
        setActiveTerm(data);
        if (data) {
          setAcademicYear(Math.floor(data / 10));
          setSemester(data % 10);
        }
      }
    });
  }, []);
  const termLabel = (term: number) => term ? `${term % 10}/${Math.floor(term / 10)}` : 'ตารางเดิม';
  async function switchTerm(target: number) {
    if (activeTerm === undefined || target === activeTerm ||
      !window.confirm(`เปลี่ยนตารางที่ใช้ทั้งวิทยาลัยเป็น ${termLabel(target)} หรือไม่? ตารางเก่าจะยังคงอยู่ แต่การเข้าถึงชั้นเรียนของครูจะเปลี่ยนตามตารางใหม่`)) return;
    const { error } = await supabase.rpc('switch_schedule_term', { expected: activeTerm, target });
    if (error) toast.error('เปลี่ยนภาคเรียนไม่ได้ กรุณาโหลดใหม่');
    else window.location.reload();
  }
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [pvcOpen, setPvcOpen] = useState(true);
  const [hvsOpen, setHvsOpen] = useState(true);
  const [timeSlots, setTimeSlots] = useState<TimeSlotConfig[]>(getScheduleTimeSlots());
  const [days, setDays] = useState<string[]>(getScheduleDays());
  const [headerTitle, setHeaderTitle] = useState<string>(getScheduleHeaderTitle());
  const [trashCount, setTrashCount] = useState<number>(() => getScheduleTrash().length);
  const [versionsCount, setVersionsCount] = useState<number>(() => getScheduleVersions().length);

  // Modals state
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [timeSlotsModalOpen, setTimeSlotsModalOpen] = useState(false);
  const [headerEditorOpen, setHeaderEditorOpen] = useState(false);
  const [addRowModalOpen, setAddRowModalOpen] = useState(false);
  const [versionsModalOpen, setVersionsModalOpen] = useState(false);
  const [trashModalOpen, setTrashModalOpen] = useState(false);
  const [clearConfirmModalOpen, setClearConfirmModalOpen] = useState(false);
  const [activeEntry, setActiveEntry] = useState<Partial<ScheduleEntry> | null>(null);

  // Sync configured period times and dynamic days
  useEffect(() => {
    const unsubSlots = onTimeSlotsChanged(slots => setTimeSlots(slots));
    const unsubDays = onDaysChanged(newDays => setDays(newDays));
    const unsubTrash = onScheduleTrashChanged(list => setTrashCount(list.length));
    const unsubVersions = onScheduleVersionsChanged(list => setVersionsCount(list.length));

    const handleTitleUpdate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setHeaderTitle(custom.detail || getScheduleHeaderTitle());
    };
    window.addEventListener('pbac_schedule_header_title_changed', handleTitleUpdate);

    return () => {
      unsubSlots();
      unsubDays();
      unsubTrash();
      unsubVersions();
      window.removeEventListener('pbac_schedule_header_title_changed', handleTitleUpdate);
    };
  }, []);

  // Fetch departments and initial schedule
  useEffect(() => {
    fetchInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Setup Supabase Realtime synchronization across all tabs and roles
  useEffect(() => {
    if (!selectedDeptId) return;

    fetchSchedule(selectedDeptId);

    const channel = supabase
      .channel(`admin-schedule-realtime-${selectedDeptId}`)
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

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const depts = await fetchAndEnsureDepartments();
      if (depts && depts.length > 0) {
        setDepartments(depts);
        setSelectedDeptId(depts[0].id);
      }
    } catch (error) {
      console.error('Error fetching initial departments:', error);
      toast.error('ไม่สามารถโหลดข้อมูลสาขาวิชาได้');
    } finally {
      setLoading(false);
    }
  };

  const scheduleRequest = useRef(0);
  const fetchSchedule = async (deptId: string) => {
    const request = ++scheduleRequest.current;
    setScheduleEntries([]);
    try {
      const { data, error } = await supabase
        .from('schedule_entries')
        .select('*')
        .eq('department_id', deptId)
        .order('period_start');

      if (error) throw error;
      if (request !== scheduleRequest.current) return;
      setScheduleEntries(((data as ScheduleEntry[]) || []).map(normalizeScheduleEntry));
    } catch (error) {
      console.error('Error fetching schedule entries:', error);
    }
  };

  const currentDept = departments.find(d => d.id === selectedDeptId);
  const yearOptions = getYearOptionsForDepartment(currentDept);
  const activeYear = clampYearForDepartment(selectedYear, currentDept);
  const yearFilteredEntries = scheduleEntries.filter(s => (s.year || 1) === activeYear);

  useEffect(() => {
    if (selectedYear !== activeYear) {
      setSelectedYear(activeYear);
    }
  }, [activeYear, selectedYear]);

  const getScheduleForDayAndPeriod = (day: string, period: number): ScheduleEntry | null => {
    return yearFilteredEntries.find(s => s.day_of_week === day && s.period_start === period) || null;
  };

  const isCoveredByPreviousColspan = (day: string, currentPeriod: number): boolean => {
    return yearFilteredEntries.some(e => {
      if (e.day_of_week !== day) return false;
      const start = e.period_start;
      const end = start + (e.period_span || 1) - 1;
      return currentPeriod > start && currentPeriod <= end;
    });
  };

  const handleOpenAddModal = (day?: string, period?: number) => {
    setActiveEntry({
      department_id: selectedDeptId,
      year: activeYear,
      day_of_week: day || 'จันทร์',
      period_start: period || 1,
      period_span: 1,
      subject_name: '',
      teacher_name: '',
      room_name: '',
    });
    setEntryModalOpen(true);
  };

  const handleOpenEditModal = (entry: ScheduleEntry) => {
    setActiveEntry(entry);
    setEntryModalOpen(true);
  };

  // Build matrix for export compatibility
  const buildExportMatrix = () => {
    const matrix: Record<string, ({ subject: string; teacher: string; room: string; colspan: number } | null)[]> = {};
    days.forEach(day => {
      matrix[day] = Array(Math.max(timeSlots.length, 9)).fill(null);
    });

    yearFilteredEntries.forEach(entry => {
      const idx = entry.period_start - 1;
      if (idx >= 0 && matrix[entry.day_of_week]) {
        matrix[entry.day_of_week][idx] = {
          subject: entry.subject_name || '',
          teacher: entry.teacher_name || '',
          room: entry.room_name || '',
          colspan: entry.period_span || 1,
        };
      }
    });

    return matrix;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
          <p className="text-xs text-muted-foreground">กำลังโหลดระบบจัดตารางเรียน...</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {activeTerm !== undefined && <section className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 text-sm">
        <strong>ตารางที่ใช้ทั้งวิทยาลัย · {termLabel(activeTerm)}</strong>
        <label>ปีการศึกษา พ.ศ. <input className="w-24 rounded-lg border bg-background p-2" type="number"
          value={academicYear} min={2500} max={2999} onChange={e => setAcademicYear(Number(e.target.value))} /></label>
        <label>ภาคเรียน <select className="rounded-lg border bg-background p-2" value={semester}
          onChange={e => setSemester(Number(e.target.value))}>
          <option value={1}>1</option><option value={2}>2</option><option value={3}>ฤดูร้อน</option>
        </select></label>
        <Button disabled={!Number.isInteger(academicYear) || academicYear < 2500 || academicYear > 2999 || activeTerm === academicYear * 10 + semester}
          onClick={() => switchTerm(academicYear * 10 + semester)}>เปลี่ยนภาคเรียน</Button>
        {activeTerm !== 0 && <Button variant="outline" onClick={() => switchTerm(0)}>ใช้ตารางเดิม</Button>}
      </section>}
      {/* ═══════════ TOP HEADER & CONTROLS ═══════════ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary shadow-xs">
              <Calendar size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">ระบบจัดตารางเรียน</h1>
              <p className="text-xs text-muted-foreground">
                จัดการ เพิ่ม ลบ ปรับเวลา และแก้ไขตารางเรียนทุกสาขาวิชา ซิงค์ตรงกับนักเรียนและอาจารย์ทันที
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="gap-1.5 text-xs font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-md cursor-pointer"
          >
            <Plus size={15} />
            เพิ่มตารางเรียนใหม่
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setHeaderEditorOpen(true)}
            className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            title="แก้ไขข้อความหัวตาราง วัน และช่วงเวลาที่ลูกศรชี้"
          >
            <Edit3 size={15} className="text-primary" />
            แก้ไขข้อความหัวตาราง/เวลา
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setAddRowModalOpen(true)}
            className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            title="เพิ่มช่อง/แถวตารางเรียนใหม่ (สร้างช่องอัตโนมัติเต็มแถว หรือระบุจำนวนช่อง)"
          >
            <Plus size={15} className="text-emerald-600" />
            เพิ่มช่อง/แถวตาราง
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setVersionsModalOpen(true)}
            className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            title="บันทึกตารางเก่าและตารางใหม่ พร้อมสลับใช้งาน"
          >
            <History size={15} className="text-amber-500" />
            <span>ตารางเก่า/ใหม่</span>
            {versionsCount > 0 && (
              <span className="text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded-full">
                {versionsCount}
              </span>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setTrashModalOpen(true)}
            className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            title="ถังขยะตารางเรียนที่ลบออก แยกตามหมวดหมู่ชั้น และกู้คืนได้ตลอดเวลา"
          >
            <Trash2 size={15} className="text-rose-500" />
            <span>ถังขยะ</span>
            {trashCount > 0 && (
              <span className="text-[10px] bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold px-1.5 py-0.5 rounded-full">
                {trashCount}
              </span>
            )}
          </Button>

          {scheduleEntries.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setClearConfirmModalOpen(true)}
              className="gap-1.5 text-xs rounded-xl border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 cursor-pointer"
              title="ลบตารางทั้งหมดของสาขานี้ และสำรองเก็บไว้ในถังขยะอัตโนมัติ"
            >
              <Trash2 size={14} />
              ลบตารางทั้งหมด
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const deptName = `${currentDept?.name || 'Unknown'} (ปี ${activeYear})`;
              exportScheduleToPdf(
                buildExportMatrix(),
                deptName,
                [...days],
                timeSlots
              );
              toast.success('ดาวน์โหลดไฟล์ PDF เรียบร้อย');
            }}
            className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
          >
            <FileDown size={15} />
            PDF
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const deptName = `${currentDept?.name || 'Unknown'}_ปี_${activeYear}`;
              exportScheduleToExcel(
                buildExportMatrix(),
                deptName,
                [...days],
                timeSlots
              );
              toast.success('ดาวน์โหลดไฟล์ Excel เรียบร้อย');
            }}
            className="gap-1.5 text-xs rounded-xl bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
          >
            <FileSpreadsheet size={15} className="text-emerald-600" />
            Excel
          </Button>
        </div>
      </div>

      {/* ═══════════ DEPARTMENT SELECTION ACCORDION (ปวช. / ปวส.) ═══════════ */}
      <div className="mb-6 space-y-3">
        {/* ปวช. Section */}
        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-sm ">
          <button
            type="button"
            onClick={() => setPvcOpen(prev => !prev)}
            className="w-full flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-primary/[0.08] to-transparent hover:from-primary/15 transition-all text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="text-primary" size={19} />
              <span className="font-bold text-sm text-foreground">ปวช. (ประกาศนียบัตรวิชาชีพ • 3 ปี)</span>
              <span className="text-[11px] text-muted-foreground bg-muted/60 px-2.5 py-0.5 rounded-full font-medium">
                {departments.filter(d => !d.code.includes('-HV')).length} สาขาวิชา
              </span>
            </div>
            <ChevronDown
              className={`text-muted-foreground transition-transform duration-300 ${pvcOpen ? 'rotate-180' : ''
                }`}
              size={18}
            />
          </button>
          {pvcOpen && (
            <div className="px-5 py-3.5 border-t border-slate-200/60 dark:border-white/10 flex gap-2 flex-wrap bg-white/30 dark:bg-white/[0.02]">
              {departments
                .filter(d => !d.code.includes('-HV'))
                .map(dept => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => setSelectedDeptId(dept.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${selectedDeptId === dept.id
                      ? 'bg-primary text-primary-foreground shadow-sm scale-[1.02]'
                      : 'bg-white/70 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-white/80 hover:bg-primary/10 hover:border-primary/30'
                      }`}
                  >
                    {dept.name.replace('สาขาวิชา', '').replace(/\s*\(ปวช\.\)/g, '')}
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* ปวส. Section */}
        <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-sm ">
          <button
            type="button"
            onClick={() => setHvsOpen(prev => !prev)}
            className="w-full flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-amber-500/[0.08] to-transparent hover:from-amber-500/15 transition-all text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Award className="text-amber-600 dark:text-amber-400" size={19} />
              <span className="font-bold text-sm text-foreground">ปวส. (ประกาศนียบัตรวิชาชีพชั้นสูง • 2 ปี)</span>
              <span className="text-[11px] text-muted-foreground bg-muted/60 px-2.5 py-0.5 rounded-full font-medium">
                {departments.filter(d => d.code.includes('-HV')).length} สาขาวิชา
              </span>
            </div>
            <ChevronDown
              className={`text-muted-foreground transition-transform duration-300 ${hvsOpen ? 'rotate-180' : ''
                }`}
              size={18}
            />
          </button>
          {hvsOpen && (
            <div className="px-5 py-3.5 border-t border-slate-200/60 dark:border-white/10 flex gap-2 flex-wrap bg-white/30 dark:bg-white/[0.02]">
              {departments
                .filter(d => d.code.includes('-HV'))
                .map(dept => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => setSelectedDeptId(dept.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${selectedDeptId === dept.id
                      ? 'bg-amber-700 text-white shadow-sm scale-[1.02]'
                      : 'bg-white/70 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-white/80 hover:bg-amber-500/10 hover:border-amber-500/30'
                      }`}
                  >
                    {dept.name.replace('สาขาวิชา', '').replace(/\s*\(ปวส\.\)/g, '')}
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* ═══════════ CURRENT SELECTION, YEAR TABS & QUICK STATS ═══════════ */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Layers size={17} />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              ตารางเรียน: {currentDept?.name || 'เลือกสาขาวิชา'} — ปี {activeYear}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {isHvsDepartment(currentDept) ? 'ระดับ ปวส. (หลักสูตร 2 ปี)' : 'ระดับ ปวช. (หลักสูตร 3 ปี)'} • คลิกที่ช่องวิชาเพื่อแก้ไขข้อมูล หรือคลิกช่องว่างเพื่อเพิ่มวิชาใหม่
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Year Switcher Pills */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-white/10 shadow-xs ">
            {yearOptions.map(yr => {
              const yrCount = scheduleEntries.filter(s => (s.year || 1) === yr).length;
              const isSelected = activeYear === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? isHvsDepartment(currentDept)
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                  }`}
                >
                  <span>ปี {yr}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'}`}>
                    {yrCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              ปี {activeYear}: {yearFilteredEntries.length} คาบเรียน
            </span>
            <span className="flex items-center gap-1.5">
              <Info size={14} className="text-primary" />
              ซิงค์เรียลไทม์กับ นศ./ครู
            </span>
          </div>
        </div>
      </div>

      {/* ═══════════ SCHEDULE TABLE MATRIX ═══════════ */}
      <div className="bg-white/60 dark:bg-slate-950/45 backdrop-blur-2xl rounded-3xl shadow-xl shadow-slate-200/40 dark:shadow-2xl dark:shadow-black/40 border border-slate-200/80 dark:border-white/10 overflow-hidden ">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] border-collapse">
            <thead>
              <tr className="bg-slate-100/60 dark:bg-white/[0.04] border-b border-slate-200/80 dark:border-white/10">
                <th
                  onClick={() => setHeaderEditorOpen(true)}
                  className="text-center px-4 py-3.5 text-xs font-bold text-slate-700 dark:text-slate-200 border-r border-slate-200/70 dark:border-white/10 w-28 cursor-pointer hover:bg-primary/10 transition-colors group"
                  title="คลิกเพื่อแก้ไขข้อความหัวตาราง"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span>{headerTitle}</span>
                    <Edit3 size={11} className="opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
                  </div>
                </th>
                {timeSlots.map((slot, idx) => {
                  const isLunch = slot.period === 'lunch';
                  return (
                    <th
                      key={idx}
                      onClick={() => setHeaderEditorOpen(true)}
                      className={`text-center px-2 py-3 border-r border-slate-200/70 dark:border-white/10 cursor-pointer hover:bg-primary/5 transition-colors group ${isLunch
                        ? 'bg-slate-100/50 dark:bg-white/[0.02] w-24'
                        : 'min-w-[150px] w-36 md:w-40'
                        }`}
                      title="คลิกเพื่อแก้ไขชื่อคาบและช่วงเวลา"
                    >
                      <div className="font-bold text-xs text-slate-800 dark:text-white flex items-center justify-center gap-1">
                        <span>{slot.label}</span>
                        <Edit3 size={10} className="opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-white/45 font-mono mt-0.5">
                        {slot.time}
                      </div>
                    </th>
                  );
                })}
                {/* Add Period column quick button */}
                <th className="text-center px-3 py-2 w-28 shrink-0 bg-primary/[0.03] border-r border-slate-200/70 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setAddRowModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    title="เพิ่มคาบเรียนต่อท้ายตาราง (เช่น คาบ 9, คาบ 10)"
                  >
                    <Plus size={13} /> เพิ่มคาบ
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map(day => {
                return (
                  <tr
                    key={day}
                    className="border-b border-slate-200/70 dark:border-white/10 last:border-0 hover:bg-white/30 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Day Name */}
                    <td
                      onClick={() => setHeaderEditorOpen(true)}
                      className="px-3 py-4 text-center border-r border-slate-200/70 dark:border-white/10 font-bold text-xs whitespace-nowrap bg-slate-100/40 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-primary/10 transition-colors group"
                      title="คลิกเพื่อแก้ไขชื่อวันหรือแถว"
                    >
                      <div className="flex items-center justify-center gap-1 font-bold text-xs text-slate-700 dark:text-slate-200">
                        <span>{day.startsWith('วัน') ? day : `วัน${day}`}</span>
                        <Edit3 size={11} className="opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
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
                      if (periodNum === -1) return null;
                      if (isCoveredByPreviousColspan(day, periodNum)) return null;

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
                              onClick={() => handleOpenEditModal(entry)}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenAddModal(day, periodNum)}
                              className="w-full min-h-[96px] flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/70 dark:border-white/10 hover:border-primary/50 dark:hover:border-primary/50 hover:bg-primary/[0.04] dark:hover:bg-primary/[0.06] transition-all group cursor-pointer"
                              title={`คลิกเพื่อเพิ่มวิชา วัน${day} คาบที่ ${periodNum}`}
                            >
                              <Plus size={16} className="text-slate-400 group-hover:text-primary transition-colors" />
                              <span className="text-xs text-slate-400/80 group-hover:text-primary transition-colors mt-1 font-medium">
                                + เพิ่มวิชา
                              </span>
                            </button>
                          )}
                        </td>
                      );
                    })}

                    {/* Empty cell for Add Period column align */}
                    <td className="p-1.5 border-r border-slate-200/70 dark:border-white/10 bg-slate-50/20 dark:bg-white/[0.01]" />
                  </tr>
                );
              })}

              {/* ═══════════ ADD ROW ACTION BAR (ตรงเส้นสีแดงๆยาวๆข้างล่าง) ═══════════ */}
              <tr className="bg-slate-50/70 dark:bg-white/[0.01] border-t-2 border-dashed border-primary/25 hover:bg-primary/[0.02] transition-colors">
                <td colSpan={timeSlots.length + 2} className="p-3 text-center">
                  <button
                    type="button"
                    onClick={() => setAddRowModalOpen(true)}
                    className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-primary/30 hover:border-primary bg-white/60 dark:bg-white/[0.03] hover:bg-primary/5 transition-all flex items-center justify-center gap-3 group cursor-pointer shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-primary/10 group-hover:bg-primary group-hover:text-white text-primary flex items-center justify-center transition-colors shadow-2xs">
                      <Plus size={18} />
                    </div>
                    <div className="text-left">
                      <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-primary transition-colors flex items-center gap-2">
                        <span>+ เพิ่มช่องตารางเรียน / เพิ่มแถววันใหม่</span>
                        <span className="text-[10px] font-bold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full">
                          สร้างช่องอัตโนมัติเต็มแถวยาวๆ หรือเลือกจำนวนช่อง
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        คลิกเพื่อสร้างแถววันเสาร์, อาทิตย์ หรือแถวตารางคาบเรียนใหม่ตามความยาวตาราง ({timeSlots.length} คาบ) หรือเพิ่มคาบต่อจาก คาบ 8 (14:30 - 15:20)
                      </p>
                    </div>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════════ MODALS ═══════════ */}
      {/* Schedule Entry Add/Edit Modal */}
      <ScheduleEntryModal
        termKey={activeTerm}
        open={entryModalOpen}
        onOpenChange={setEntryModalOpen}
        entry={activeEntry}
        departments={departments}
        defaultDepartmentId={selectedDeptId}
        defaultYear={activeYear}
        onSaved={() => fetchSchedule(selectedDeptId)}
      />

      {/* Period Times Editor Modal */}
      <ScheduleTimeSlotsModal
        open={timeSlotsModalOpen}
        onOpenChange={setTimeSlotsModalOpen}
        onSaved={slots => setTimeSlots(slots)}
      />

      {/* Header and Day Texts Editor Modal */}
      <ScheduleHeaderEditorModal
        open={headerEditorOpen}
        onOpenChange={setHeaderEditorOpen}
        onSaved={() => {
          setHeaderTitle(getScheduleHeaderTitle());
          setDays(getScheduleDays());
          setTimeSlots(getScheduleTimeSlots());
        }}
      />

      {/* Add Row / Auto Generate Slots Modal (ตรงเส้นสีแดงๆยาวๆข้างล่าง) */}
      <ScheduleAddRowModal
        open={addRowModalOpen}
        onOpenChange={setAddRowModalOpen}
        onAdded={(newDays, newSlots) => {
          setDays(newDays);
          setTimeSlots(newSlots);
        }}
      />

      {/* Schedule Versions Modal (บันทึกตารางเก่า / ตารางใหม่) */}
      <ScheduleVersionsModal
        open={versionsModalOpen}
        onOpenChange={setVersionsModalOpen}
        department={currentDept || null}
        currentEntries={scheduleEntries}
        currentDays={days}
        currentTimeSlots={timeSlots}
        onRestored={() => fetchSchedule(selectedDeptId)}
      />

      {/* Schedule Trash Bin Modal (ถังขยะและกู้คืน) */}
      <ScheduleTrashModal
        open={trashModalOpen}
        onOpenChange={setTrashModalOpen}
        onRestored={() => fetchSchedule(selectedDeptId)}
      />

      {/* Schedule Clear Confirmation Modal (ลบและสำรองเข้าถังขยะ) */}
      <ScheduleClearConfirmModal
        open={clearConfirmModalOpen}
        onOpenChange={setClearConfirmModalOpen}
        department={currentDept || null}
        entries={scheduleEntries}
        onCleared={() => fetchSchedule(selectedDeptId)}
      />
    </AdminLayout>
  );
};

export default AdminSchedule;
