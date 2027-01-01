import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { BookOpen, User, MapPin, Calendar, Clock, Layers, Trash2, Check, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import {
  ScheduleEntry,
  Department,
  Teacher,
  SubjectItem,
  RoomItem,
  DAYS_OF_WEEK,
  clampYearForDepartment,
  encodeScheduleDay,
  supportsScheduleYear,
  getYearOptionsForDepartment,
  parseScheduleDay,
} from '@/services/scheduleService';
import { toast } from 'sonner';

interface ScheduleEntryModalProps {
  termKey?: number;
  draft?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry?: Partial<ScheduleEntry> | null;
  departments: Department[];
  defaultDepartmentId?: string;
  defaultYear?: number;
  onSaved: () => void;
}

export function ScheduleEntryModal({
  termKey,
  draft = false,
  open,
  onOpenChange,
  entry,
  departments,
  defaultDepartmentId,
  defaultYear = 1,
  onSaved,
}: ScheduleEntryModalProps) {
  const [formData, setFormData] = useState({
    id: '',
    department_id: '',
    year: 1,
    day_of_week: 'จันทร์',
    period_start: 1,
    period_span: 1,
    subject_name: '',
    subject_id: '',
    teacher_name: '',
    teacher_id: '',
    room_name: '',
    room_id: '',
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Auto-complete suggestions
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [subjectQuery, setSubjectQuery] = useState('');
  const [teacherQuery, setTeacherQuery] = useState('');
  const [roomQuery, setRoomQuery] = useState('');

  const [showSubjectList, setShowSubjectList] = useState(false);
  const [showTeacherList, setShowTeacherList] = useState(false);
  const [showRoomList, setShowRoomList] = useState(false);

  useEffect(() => {
    if (open) {
      fetchDropdownData();

      const initialDept = entry?.department_id || defaultDepartmentId || departments[0]?.id || '';
      const matchedDept = departments.find(d => d.id === initialDept);
      const parsedDay = parseScheduleDay(entry?.day_of_week);
      const initialYear = clampYearForDepartment(entry?.year ?? (entry?.id ? parsedDay.year : defaultYear), matchedDept);
      setFormData({
        id: entry?.id || '',
        department_id: initialDept,
        year: initialYear,
        day_of_week: parsedDay.day || 'จันทร์',
        period_start: entry?.period_start || 1,
        period_span: entry?.period_span || 1,
        subject_name: entry?.subject_name || '',
        subject_id: entry?.subject_id || '',
        teacher_name: entry?.teacher_name || '',
        teacher_id: entry?.teacher_id || '',
        room_name: entry?.room_name || '',
        room_id: entry?.room_id || '',
      });
      setSubjectQuery(entry?.subject_name || '');
      setTeacherQuery(entry?.teacher_name || '');
      setRoomQuery(entry?.room_name || '');
      setShowSubjectList(false);
      setShowTeacherList(false);
      setShowRoomList(false);
    }
  }, [open, entry, defaultDepartmentId, defaultYear, departments]);

  const fetchDropdownData = async () => {
    try {
      const [subjectsRes, teachersRes, roomsRes] = await Promise.all([
        supabase.from('subjects').select('id, code, name').order('name'),
        supabase.from('teachers').select('id, name, department_id, email').order('name'),
        supabase.from('rooms').select('id, name, building').order('name'),
      ]);

      if (subjectsRes.data) setSubjects(subjectsRes.data);
      if (teachersRes.data) setTeachers(teachersRes.data);
      if (roomsRes.data) setRooms(roomsRes.data);
    } catch (err) {
      console.error('Error fetching dropdowns in modal:', err);
    }
  };

  const handleSelectSubject = (s: SubjectItem) => {
    setFormData(prev => ({
      ...prev,
      subject_name: s.name,
      subject_id: s.id,
    }));
    setSubjectQuery(s.name);
    setShowSubjectList(false);
  };

  const handleSelectTeacher = (t: Teacher) => {
    setFormData(prev => ({
      ...prev,
      teacher_name: t.name,
      teacher_id: t.id,
    }));
    setTeacherQuery(t.name);
    setShowTeacherList(false);
  };

  const handleSelectRoom = (r: RoomItem) => {
    const displayName = r.building ? `${r.name} (${r.building})` : r.name;
    setFormData(prev => ({
      ...prev,
      room_name: displayName,
      room_id: r.id,
    }));
    setRoomQuery(displayName);
    setShowRoomList(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.department_id) {
      toast.error('กรุณาเลือกสาขาวิชา');
      return;
    }
    if (!formData.subject_name.trim()) {
      toast.error('กรุณาระบุชื่อรายวิชา');
      return;
    }

    if (!formData.subject_id || !formData.teacher_id || (formData.room_name.trim() && !formData.room_id)) {
      toast.error('เลือกวิชา อาจารย์ และห้องที่ระบุจากรายการแนะนำก่อนบันทึก');
      return;
    }
    if (formData.period_start + formData.period_span > 10) {
      toast.error('ช่วงเวลาเกินคาบ 9');
      return;
    }
    setSaving(true);
    try {
      const selectedDept = departments.find(d => d.id === formData.department_id);
      const validYear = clampYearForDepartment(formData.year, selectedDept);
      const payload = {
        ...(termKey === undefined ? {} : { term_key: termKey }),
        department_id: formData.department_id,
        ...(await supportsScheduleYear()
          ? { day_of_week: parseScheduleDay(formData.day_of_week).day, year: validYear }
          : { day_of_week: encodeScheduleDay(formData.day_of_week, validYear) }),
        period_start: Number(formData.period_start),
        period_span: Number(formData.period_span),
        subject_name: formData.subject_name.trim(),
        subject_id: formData.subject_id || null,
        teacher_name: formData.teacher_name.trim() || null,
        teacher_id: formData.teacher_id || null,
        room_name: formData.room_name.trim() || null,
        room_id: formData.room_id || null,
      };

      if (draft && termKey !== undefined) {
        const { error } = await supabase.rpc('edit_term_draft', { target: termKey, entry: payload });
        if (error) throw error;
        toast.success('เพิ่มคาบในฉบับร่างแล้ว');
      } else if (formData.id) {
        // Update existing entry
        const { error } = await supabase
          .from('schedule_entries')
          .update(payload)
          .eq('id', formData.id).select('id').single();

        if (error) throw error;
        toast.success(`อัปเดตวิชา "${payload.subject_name}" เรียบร้อยแล้ว`);
      } else {
        // Insert new entry
        const { error } = await supabase
          .from('schedule_entries')
          .insert(payload);

        if (error) throw error;
        toast.success(`เพิ่มวิชา "${payload.subject_name}" ในตารางเรียนแล้ว`);
      }

      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      console.error('Error saving schedule entry:', err);
      const conflict = err.code === '23P01' || err.code === '23505';
      const resource = err.message?.includes('slot_teacher') ? 'อาจารย์' :
        err.message?.includes('slot_room') ? 'ห้อง' : 'ชั้นเรียน';
      toast.error(conflict ? `${resource}มีคาบเรียนซ้อนกัน กรุณาเลือกช่วงเวลาอื่น`
        : err.code === 'P0001' ? err.message : 'บันทึกไม่ได้ กรุณาโหลดตารางล่าสุด');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!formData.id) return;
    if (!window.confirm(`ต้องการลบรายวิชา "${formData.subject_name}" ออกจากตารางเรียนใช่หรือไม่?`)) {
      return;
    }

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('schedule_entries')
        .delete()
        .eq('id', formData.id).select('id').single();

      if (error) throw error;
      toast.success('ลบรายวิชาออกจากตารางเรียนเรียบร้อยแล้ว');
      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      console.error('Error deleting schedule entry:', err);
      toast.error(err.code === '23503' ? 'ลบไม่ได้ คาบนี้มีประวัติเช็กชื่อแล้ว' : 'ลบไม่ได้ กรุณาโหลดตารางล่าสุด');
    } finally {
      setDeleting(false);
    }
  };

  const filteredSubjects = subjects.filter(
    s =>
      s.name.toLowerCase().includes(subjectQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(subjectQuery.toLowerCase())
  );

  const filteredTeachers = teachers.filter(t =>
    t.name.toLowerCase().includes(teacherQuery.toLowerCase())
  );

  const filteredRooms = rooms.filter(
    r =>
      r.name.toLowerCase().includes(roomQuery.toLowerCase()) ||
      (r.building && r.building.toLowerCase().includes(roomQuery.toLowerCase()))
  );

  const isEdit = Boolean(formData.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl bg-card/95 dark:bg-slate-950/90 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6">
        <DialogHeader className="pb-3 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary">
              <Calendar size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                {isEdit ? 'แก้ไขข้อมูลตารางเรียน' : 'เพิ่มตารางเรียนใหม่'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                กำหนดรายละเอียดวิชา อาจารย์ผู้สอน ห้องเรียน วัน และคาบเรียนให้เชื่อมโยงกันทั้งระบบ
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="py-4 space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          {/* Department & Year Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <Layers size={14} className="text-primary" />
                <span>สาขาวิชา (Department)</span>
              </label>
              <select
                value={formData.department_id}
                onChange={e => {
                  const nextDeptId = e.target.value;
                  const nextDept = departments.find(d => d.id === nextDeptId);
                  setFormData(prev => ({
                    ...prev,
                    department_id: nextDeptId,
                    year: clampYearForDepartment(prev.year, nextDept),
                  }));
                }}
                className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
                required
              >
                <option value="" disabled>-- เลือกสาขาวิชา --</option>
                <optgroup label="ระดับ ปวช. (3 ปี)">
                  {departments
                    .filter(d => !d.code.includes('-HV'))
                    .map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="ระดับ ปวส. (2 ปี)">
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
            <div>
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <Calendar size={14} className="text-primary" />
                <span>ชั้นปี (Year)</span>
              </label>
              <select
                value={formData.year}
                onChange={e => setFormData({ ...formData, year: Number(e.target.value) })}
                className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
              >
                {getYearOptionsForDepartment(departments.find(d => d.id === formData.department_id)).map(yr => (
                  <option key={yr} value={yr}>
                    ปี {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subject Name with Search Dropdown */}
          <div className="relative">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
              <BookOpen size={14} className="text-primary" />
              <span>ชื่อรายวิชา (Subject Name)</span>
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={subjectQuery}
                onChange={e => {
                  setSubjectQuery(e.target.value);
                  setFormData({ ...formData, subject_name: e.target.value, subject_id: '' });
                  setShowSubjectList(true);
                }}
                onFocus={() => setShowSubjectList(true)}
                placeholder="พิมพ์ชื่อวิชา หรือคลิกเลือกจากรายการ..."
                className="w-full text-xs font-medium pl-9 pr-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
                required
              />
            </div>

            {/* Dropdown Suggestions */}
            {showSubjectList && filteredSubjects.length > 0 && (
              <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl bg-card dark:bg-slate-900 border border-border shadow-xl p-1.5 space-y-1 ">
                {filteredSubjects.slice(0, 10).map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSubject(s)}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-primary/10 hover:text-primary transition-colors flex items-center justify-between"
                  >
                    <span className="font-semibold text-foreground">{s.name}</span>
                    <span className="text-[10px] text-muted-foreground font-mono bg-muted/60 px-1.5 py-0.5 rounded">
                      {s.code}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Teacher and Room (2 columns) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Teacher Name */}
            <div className="relative">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <User size={14} className="text-primary" />
                <span>อาจารย์ผู้สอน (Teacher)</span>
              </label>
              <input
                type="text"
                value={teacherQuery}
                onChange={e => {
                  setTeacherQuery(e.target.value);
                  setFormData({ ...formData, teacher_name: e.target.value, teacher_id: '' });
                  setShowTeacherList(true);
                }}
                onFocus={() => setShowTeacherList(true)}
                placeholder="พิมพ์ชื่ออาจารย์เพื่อค้นหา"
                className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
              />

              {showTeacherList && filteredTeachers.length > 0 && (
                <div className="absolute z-50 left-0 right-0 mt-1 max-h-44 overflow-y-auto rounded-xl bg-card dark:bg-slate-900 border border-border shadow-xl p-1.5 space-y-1 ">
                  {filteredTeachers.slice(0, 8).map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectTeacher(t)}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs hover:bg-primary/10 hover:text-primary transition-colors flex items-center justify-between"
                    >
                      <span className="font-medium text-foreground">{t.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Room Name */}
            <div className="relative">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <MapPin size={14} className="text-primary" />
                <span>ห้องเรียน (Room)</span>
              </label>
              <input
                type="text"
                value={roomQuery}
                onChange={e => {
                  setRoomQuery(e.target.value);
                  setFormData({ ...formData, room_name: e.target.value, room_id: '' });
                  setShowRoomList(true);
                }}
                onFocus={() => setShowRoomList(true)}
                placeholder="เช่น ห้องปฏิบัติการคอมพิวเตอร์ 402"
                className="w-full text-xs font-medium px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
              />

              {showRoomList && filteredRooms.length > 0 && (
                <div className="absolute z-50 left-0 right-0 mt-1 max-h-44 overflow-y-auto rounded-xl bg-card dark:bg-slate-900 border border-border shadow-xl p-1.5 space-y-1 ">
                  {filteredRooms.slice(0, 8).map(r => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelectRoom(r)}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs hover:bg-primary/10 hover:text-primary transition-colors flex items-center justify-between"
                    >
                      <span className="font-medium text-foreground">{r.name}</span>
                      {r.building && (
                        <span className="text-[10px] text-muted-foreground">{r.building}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Day, Period Start, and Period Span (3 columns) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Day of Week */}
            <div>
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <Calendar size={14} className="text-primary" />
                <span>วันเรียน (Day)</span>
              </label>
              <select
                value={formData.day_of_week}
                onChange={e => setFormData({ ...formData, day_of_week: e.target.value })}
                className="w-full text-xs font-medium px-3 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
              >
                {DAYS_OF_WEEK.map(d => (
                  <option key={d} value={d}>
                    วัน{d}
                  </option>
                ))}
              </select>
            </div>

            {/* Period Start */}
            <div>
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <Clock size={14} className="text-primary" />
                <span>คาบเริ่มต้น (Start)</span>
              </label>
              <select
                value={formData.period_start}
                onChange={e => setFormData({ ...formData, period_start: parseInt(e.target.value, 10) })}
                className="w-full text-xs font-medium px-3 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(p => (
                  <option key={p} value={p}>
                    คาบ {p}
                  </option>
                ))}
              </select>
            </div>

            {/* Period Span (Colspan) */}
            <div>
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-1.5">
                <Layers size={14} className="text-primary" />
                <span>จำนวนคาบต่อเนื่อง (Span)</span>
              </label>
              <select
                value={formData.period_span}
                onChange={e => setFormData({ ...formData, period_span: parseInt(e.target.value, 10) })}
                className="w-full text-xs font-medium px-3 py-2.5 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 focus:ring-2 focus:ring-primary/20 focus:outline-none "
              >
                <option value={1}>1 คาบ (50 นาที)</option>
                <option value={2}>2 คาบ (1 ชม. 40 นาที)</option>
                <option value={3}>3 คาบ (2 ชม. 30 นาที)</option>
                <option value={4}>4 คาบ (3 ชม. 20 นาที)</option>
              </select>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-border/40 gap-3">
            {isEdit ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDelete}
                disabled={deleting || saving}
                className="text-destructive hover:text-destructive hover:bg-destructive/10 text-xs rounded-xl gap-1.5"
              >
                <Trash2 size={14} />
                {deleting ? 'กำลังลบ...' : 'ลบรายวิชานี้'}
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-xs rounded-xl"
              >
                ยกเลิก
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="gap-1.5 text-xs rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md"
              >
                <Check size={14} />
                {saving ? 'กำลังบันทึก...' : isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มตารางเรียน'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
