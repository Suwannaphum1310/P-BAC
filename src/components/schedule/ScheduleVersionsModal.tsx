import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { History, Save, RotateCcw, Trash2, Calendar, Check, Layers, Clock, Sparkles } from 'lucide-react';
import {
  ScheduleEntry,
  Department,
  TimeSlotConfig,
  ScheduleVersion,
  getScheduleVersions,
  saveScheduleVersion,
  deleteScheduleVersion,
  onScheduleVersionsChanged,
  saveScheduleDays,
  saveScheduleTimeSlots,
  encodeScheduleDay,
} from '@/services/scheduleService';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ScheduleVersionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department: Department | null;
  currentEntries: ScheduleEntry[];
  currentDays: string[];
  currentTimeSlots: TimeSlotConfig[];
  onRestored: () => void;
}

export function ScheduleVersionsModal({
  open,
  onOpenChange,
  department,
  currentEntries,
  currentDays,
  currentTimeSlots,
  onRestored,
}: ScheduleVersionsModalProps) {
  const [versions, setVersions] = useState<ScheduleVersion[]>([]);
  const [newVersionName, setNewVersionName] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ปวช.');
  const [note, setNote] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const isHvs = department?.code.includes('-HV') || department?.name.includes('ปวส');

  useEffect(() => {
    if (open) {
      setVersions(getScheduleVersions(department?.id));
      setSelectedLevel(isHvs ? 'ปวส.1' : 'ปวช.1');
      setNewVersionName('');
      setNote('');
    }
  }, [open, department?.id, isHvs]);

  useEffect(() => {
    const unsub = onScheduleVersionsChanged(list => {
      if (department?.id) {
        setVersions(list.filter(v => v.department_id === department.id));
      } else {
        setVersions(list);
      }
    });
    return unsub;
  }, [department?.id]);

  const handleSaveCurrentVersion = () => {
    if (!department) return;
    const name = newVersionName.trim() || `ตารางบันทึก วันที่ ${new Date().toLocaleDateString('th-TH')}`;

    saveScheduleVersion({
      name,
      department_id: department.id,
      department_name: department.name,
      department_code: department.code,
      level: selectedLevel,
      entries: [...currentEntries],
      days: [...currentDays],
      timeSlots: [...currentTimeSlots],
      note: note.trim() || undefined,
    });

    toast.success(`บันทึกเวอร์ชัน "${name}" เรียบร้อยแล้ว (${currentEntries.length} คาบ)`);
    setNewVersionName('');
    setNote('');
  };

  const handleApplyVersion = async (version: ScheduleVersion) => {
    if (!department) return;

    if (!confirm(`ต้องการนำ "${version.name}" มาใช้งานแทนที่ตารางปัจจุบันหรือไม่? ข้อมูลตารางปัจจุบันจะถูกแทนที่ด้วยเวอร์ชันนี้`)) {
      return;
    }

    setIsApplying(true);
    try {
      // 1. Delete current entries in Supabase
      await supabase
        .from('schedule_entries')
        .delete()
        .eq('department_id', department.id);

      // 2. Insert entries from version
      if (version.entries && version.entries.length > 0) {
        const payload = version.entries.map(e => ({
          department_id: department.id,
          day_of_week: encodeScheduleDay(e.day_of_week, e.year),
          period_start: e.period_start,
          period_span: e.period_span || 1,
          subject_id: e.subject_id || null,
          subject_name: e.subject_name || null,
          teacher_id: e.teacher_id || null,
          teacher_name: e.teacher_name || null,
          room_id: e.room_id || null,
          room_name: e.room_name || null,
        }));

        const { error } = await supabase.from('schedule_entries').insert(payload);
        if (error) throw error;
      }

      // 3. Restore days & time slots if present
      if (version.days && version.days.length > 0) {
        saveScheduleDays(version.days);
      }
      if (version.timeSlots && version.timeSlots.length > 0) {
        saveScheduleTimeSlots(version.timeSlots);
      }

      toast.success(`นำ "${version.name}" มาใช้งานเรียบร้อยแล้ว`);
      onRestored();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      toast.error('เกิดข้อผิดพลาดในการโหลดตารางเวอร์ชันนี้');
    } finally {
      setIsApplying(false);
    }
  };

  const handleDeleteVersion = (id: string, name: string) => {
    if (confirm(`ต้องการลบประวัติตาราง "${name}" หรือไม่?`)) {
      deleteScheduleVersion(id);
      toast.info('ลบเวอร์ชันออกจากประวัติเรียบร้อย');
    }
  };

  const levelOptions = isHvs
    ? ['ปวส.1', 'ปวส.2', 'ปวส.']
    : ['ปวช.1', 'ปวช.2', 'ปวช.3', 'ปวช.'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl bg-card/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6 max-h-[85vh] flex flex-col">
        <DialogHeader className="pb-3 border-b border-border/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 border border-amber-500/25 flex items-center justify-center text-amber-500">
              <History size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                บันทึกตารางเก่า / ตารางใหม่ (Schedule Versions)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                บันทึกสำเนาตารางเก็บไว้เป็นเวอร์ชัน และสลับนำตารางเก่าหรือตารางใหม่มาใช้งานได้ตลอดเวลา
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4 space-y-6 overflow-y-auto flex-1 pr-1">
          {/* Section 1: Save Current Table as New Version */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3 ">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Save size={14} className="text-primary" />
                <span>บันทึกตารางปัจจุบันเป็นเวอร์ชันใหม่ ({department?.name})</span>
              </Label>
              <Badge variant="outline" className="text-[10px]">
                ปัจจุบันมี {currentEntries.length} คาบ
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2 space-y-1">
                <Input
                  value={newVersionName}
                  onChange={e => setNewVersionName(e.target.value)}
                  placeholder="เช่น ตารางใหม่ เทอม 2/2569, ตารางเก่าก่อนแก้"
                  className="h-9 text-xs rounded-xl "
                />
              </div>

              <div className="space-y-1">
                <select
                  value={selectedLevel}
                  onChange={e => setSelectedLevel(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary "
                >
                  {levelOptions.map(lvl => (
                    <option key={lvl} value={lvl}>
                      ระดับ {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Input
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="หมายเหตุเพิ่มเติม (ถ้ามี) เช่น ปรับปรุงชั่วโมงปฏิบัติการ"
                className="h-8 text-xs rounded-xl flex-1 "
              />
              <Button
                type="button"
                onClick={handleSaveCurrentVersion}
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl gap-1.5 shrink-0 shadow-sm"
              >
                <Save size={13} /> บันทึกเวอร์ชันนี้
              </Button>
            </div>
          </div>

          {/* Section 2: List of Saved Versions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Layers size={14} className="text-amber-500" />
                <span>รายการตารางที่บันทึกไว้ในระบบ ({versions.length} รายการ)</span>
              </Label>
            </div>

            {versions.length === 0 ? (
              <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-border/80 text-muted-foreground space-y-2 ">
                <History className="w-8 h-8 mx-auto opacity-30" />
                <p className="text-xs">ยังไม่มีประวัติตารางที่บันทึกไว้สำหรับสาขานี้</p>
                <p className="text-[11px] opacity-75">คุณสามารถกดบันทึกตารางปัจจุบันไว้ด้านบน เพื่อเก็บเป็นตารางเก่าหรือตารางใหม่ได้</p>
              </div>
            ) : (
              <div className="space-y-2">
                {versions.map(ver => {
                  const dateStr = new Date(ver.createdAt).toLocaleString('th-TH', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  });

                  return (
                    <div
                      key={ver.id}
                      className="p-3.5 rounded-2xl bg-background border border-border/80 hover:border-primary/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs "
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-foreground">{ver.name}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                            {ver.level}
                          </span>
                          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            {ver.entries.length} คาบ
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock size={12} /> {dateStr}
                          </span>
                          {ver.note && <span className="truncate italic opacity-85">• {ver.note}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isApplying}
                          onClick={() => handleApplyVersion(ver)}
                          className="h-8 text-xs rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1 shadow-xs"
                        >
                          <RotateCcw size={12} /> นำมาใช้งาน
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteVersion(ver.id, ver.name)}
                          className="h-8 w-8 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          title="ลบเวอร์ชันนี้"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-border/40 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs rounded-xl"
          >
            ปิดหน้าต่าง
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
