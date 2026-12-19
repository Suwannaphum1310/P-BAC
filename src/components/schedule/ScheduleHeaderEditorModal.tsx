import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Edit3, Check, RotateCcw, Calendar, Clock, Plus, Trash2 } from 'lucide-react';
import {
  TimeSlotConfig,
  getScheduleTimeSlots,
  saveScheduleTimeSlots,
  resetScheduleTimeSlots,
  getScheduleDays,
  saveScheduleDays,
  resetScheduleDays,
  getScheduleHeaderTitle,
  saveScheduleHeaderTitle,
} from '@/services/scheduleService';
import { toast } from 'sonner';

interface ScheduleHeaderEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetType?: 'corner' | 'day' | 'slot' | 'all';
  targetIndex?: number | string; // index of slot or day name
  onSaved?: () => void;
}

export function ScheduleHeaderEditorModal({
  open,
  onOpenChange,
  targetType = 'all',
  targetIndex,
  onSaved,
}: ScheduleHeaderEditorModalProps) {
  const [headerTitle, setHeaderTitle] = useState('วัน / คาบ');
  const [days, setDays] = useState<string[]>([]);
  const [slots, setSlots] = useState<TimeSlotConfig[]>([]);
  const [newDayInput, setNewDayInput] = useState('');

  useEffect(() => {
    if (open) {
      setHeaderTitle(getScheduleHeaderTitle());
      setDays(getScheduleDays());
      setSlots(getScheduleTimeSlots());
      setNewDayInput('');
    }
  }, [open]);

  const handleSaveAll = () => {
    saveScheduleHeaderTitle(headerTitle);
    saveScheduleDays(days);
    saveScheduleTimeSlots(slots);
    toast.success('บันทึกการแก้ไขข้อความหัวตารางและเวลาเรียบร้อยแล้ว');
    if (onSaved) onSaved();
    onOpenChange(false);
  };

  const handleReset = () => {
    const defaultTitle = 'วัน / คาบ';
    saveScheduleHeaderTitle(defaultTitle);
    setHeaderTitle(defaultTitle);

    const defaultDays = resetScheduleDays();
    setDays(defaultDays);

    const defaultSlots = resetScheduleTimeSlots();
    setSlots(defaultSlots);

    toast.info('คืนค่าหัวตาราง วัน และคาบเรียนเป็นค่าเริ่มต้นแล้ว');
    if (onSaved) onSaved();
  };

  const handleDayChange = (idx: number, val: string) => {
    setDays(prev => prev.map((d, i) => (i === idx ? val : d)));
  };

  const handleAddDay = () => {
    const trimmed = newDayInput.trim();
    if (!trimmed) return;
    if (days.includes(trimmed)) {
      toast.error('มีชื่อวันนี้ในตารางอยู่แล้ว');
      return;
    }
    setDays(prev => [...prev, trimmed]);
    setNewDayInput('');
  };

  const handleDeleteDay = (idx: number) => {
    if (days.length <= 1) {
      toast.error('ต้องมีอย่างน้อย 1 วันในตาราง');
      return;
    }
    setDays(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSlotLabelChange = (idx: number, val: string) => {
    setSlots(prev => prev.map((s, i) => (i === idx ? { ...s, label: val } : s)));
  };

  const handleSlotTimeChange = (idx: number, val: string) => {
    setSlots(prev => prev.map((s, i) => (i === idx ? { ...s, time: val } : s)));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl bg-card/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6 max-h-[85vh] flex flex-col">
        <DialogHeader className="pb-3 border-b border-border/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary">
              <Edit3 size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                แก้ไขข้อความหัวตาราง คาบเรียน และวัน
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                ปรับแต่งข้อความช่อง "วัน / คาบ", ชื่อคาบเรียน, เวลา และชื่อวันตามที่ต้องการ
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4 space-y-6 overflow-y-auto flex-1 pr-1">
          {/* 1. มุมซ้ายบน: ข้อความช่อง "วัน / คาบ" */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-2 ">
            <Label htmlFor="corner-title" className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span>ข้อความมุมซ้ายบนของตาราง (วัน / คาบ)</span>
            </Label>
            <Input
              id="corner-title"
              value={headerTitle}
              onChange={e => setHeaderTitle(e.target.value)}
              placeholder="เช่น วัน / คาบ, วัน \ เวลา, ระดับชั้น / คาบ"
              className="h-10 text-sm font-semibold rounded-xl bg-background "
            />
          </div>

          {/* 2. ชื่อวัน (แถวซ้ายมือของตาราง) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3 ">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Calendar size={14} className="text-primary" />
                <span>ชื่อวัน / แถวในตาราง (Days / Rows)</span>
              </Label>
              <span className="text-[11px] text-muted-foreground">{days.length} วัน</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {days.map((day, idx) => (
                <div key={idx} className="flex items-center gap-1.5 p-1.5 rounded-xl bg-background border border-border/80 ">
                  <span className="text-[11px] font-mono text-muted-foreground w-6 text-center">{idx + 1}</span>
                  <Input
                    value={day}
                    onChange={e => handleDayChange(idx, e.target.value)}
                    className="h-8 text-xs font-bold border-0 focus-visible:ring-1 "
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteDay(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    title="ลบวันนี้"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>

            {/* เพิ่มวันใหม่ */}
            <div className="flex items-center gap-2 pt-2 border-t border-border/40">
              <Input
                value={newDayInput}
                onChange={e => setNewDayInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddDay())}
                placeholder="เช่น เสาร์, อาทิตย์, กิจกรรมเสริม"
                className="h-9 text-xs rounded-xl "
              />
              <Button type="button" onClick={handleAddDay} size="sm" variant="outline" className="h-9 rounded-xl text-xs gap-1 shrink-0">
                <Plus size={14} /> เพิ่มวัน
              </Button>
            </div>
          </div>

          {/* 3. คาบเรียนและเวลา (หัวคอลัมน์ด้านบน) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3 ">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Clock size={14} className="text-amber-500" />
                <span>ข้อความชื่อคาบและช่วงเวลา (Periods & Time Slots)</span>
              </Label>
              <span className="text-[11px] text-muted-foreground">{slots.length} คาบ</span>
            </div>

            <div className="space-y-2">
              {slots.map((slot, idx) => {
                const isLunch = slot.period === 'lunch';
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                      isLunch
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-background border-border/80'
                    }`}
                  >
                    <div className="w-28 shrink-0">
                      <Input
                        value={slot.label}
                        onChange={e => handleSlotLabelChange(idx, e.target.value)}
                        placeholder="ชื่อคาบ"
                        className="h-8 text-xs font-bold "
                      />
                    </div>
                    <div className="flex-1">
                      <Input
                        value={slot.time}
                        onChange={e => handleSlotTimeChange(idx, e.target.value)}
                        placeholder="ช่วงเวลา เช่น 08:40 - 09:30"
                        className="h-8 text-xs font-mono "
                      />
                    </div>
                    {isLunch && (
                      <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/20 px-2 py-1 rounded-md shrink-0">
                        พัก
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-border/40 shrink-0 flex items-center justify-between sm:justify-between w-full">
          <Button
            type="button"
            variant="ghost"
            onClick={handleReset}
            className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RotateCcw size={14} /> คืนค่าเริ่มต้น
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs rounded-xl"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              onClick={handleSaveAll}
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl gap-1.5 shadow-md"
            >
              <Check size={14} /> บันทึกการเปลี่ยนแปลง
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
