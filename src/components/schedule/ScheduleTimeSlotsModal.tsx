import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Clock, Plus, Trash2, RotateCcw, Check } from 'lucide-react';
import { TimeSlotConfig, getScheduleTimeSlots, saveScheduleTimeSlots, resetScheduleTimeSlots } from '@/services/scheduleService';
import { toast } from 'sonner';

interface ScheduleTimeSlotsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (slots: TimeSlotConfig[]) => void;
}

export function ScheduleTimeSlotsModal({ open, onOpenChange, onSaved }: ScheduleTimeSlotsModalProps) {
  const [slots, setSlots] = useState<TimeSlotConfig[]>([]);

  useEffect(() => {
    if (open) {
      setSlots(getScheduleTimeSlots());
    }
  }, [open]);

  const handleTimeChange = (index: number, newTime: string) => {
    setSlots(prev => prev.map((s, i) => (i === index ? { ...s, time: newTime } : s)));
  };

  const handleLabelChange = (index: number, newLabel: string) => {
    setSlots(prev => prev.map((s, i) => (i === index ? { ...s, label: newLabel } : s)));
  };

  const handleAddSlot = () => {
    // Find highest period number
    const numericPeriods = slots
      .map(s => (typeof s.period === 'number' ? s.period : 0))
      .filter(n => n > 0);
    const nextPeriod = numericPeriods.length > 0 ? Math.max(...numericPeriods) + 1 : 1;

    const newSlot: TimeSlotConfig = {
      period: nextPeriod,
      time: '15:20 - 16:10',
      label: `คาบ ${nextPeriod}`,
    };
    setSlots(prev => [...prev, newSlot]);
  };

  const handleDeleteSlot = (index: number) => {
    setSlots(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    saveScheduleTimeSlots(slots);
    toast.success('บันทึกการปรับเวลาตารางเรียนเรียบร้อยแล้ว');
    if (onSaved) onSaved(slots);
    onOpenChange(false);
  };

  const handleReset = () => {
    const defaults = resetScheduleTimeSlots();
    setSlots(defaults);
    toast.info('คืนค่าเวลาคาบเรียนเป็นค่าเริ่มต้นเรียบร้อยแล้ว');
    if (onSaved) onSaved(defaults);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl bg-card/95 dark:bg-slate-950/90 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6">
        <DialogHeader className="pb-3 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary">
              <Clock size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                ปรับแต่งเวลาของคาบเรียน (Period Times)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                กำหนดช่วงเวลาและชื่อคาบเรียน ระบบจะซิงค์แสดงผลตรงกันทั้งฝั่งนักเรียน อาจารย์ และผู้ดูแลระบบ
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4 max-h-[55vh] overflow-y-auto space-y-3 pr-1">
          {slots.map((slot, index) => {
            const isLunch = slot.period === 'lunch';
            return (
              <div
                key={index}
                className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${
                  isLunch
                    ? 'bg-amber-500/[0.06] border-amber-500/25 dark:bg-amber-500/[0.08]'
                    : 'bg-white/60 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/10'
                } `}
              >
                <div className="w-20 shrink-0">
                  <input
                    type="text"
                    value={slot.label}
                    onChange={e => handleLabelChange(index, e.target.value)}
                    className="w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-background border border-border focus:ring-2 focus:ring-primary/20 focus:outline-none "
                    placeholder="เช่น คาบ 1"
                  />
                </div>

                <div className="flex-1">
                  <input
                    type="text"
                    value={slot.time}
                    onChange={e => handleTimeChange(index, e.target.value)}
                    className="w-full text-xs font-mono px-3 py-1.5 rounded-lg bg-background border border-border focus:ring-2 focus:ring-primary/20 focus:outline-none "
                    placeholder="เช่น 08:10 - 08:40"
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteSlot(index)}
                  className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg shrink-0"
                  title="ลบคาบนี้"
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border/40 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddSlot}
              className="gap-1.5 text-xs rounded-xl border-dashed"
            >
              <Plus size={14} />
              เพิ่มคาบเรียน
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="gap-1.5 text-xs text-muted-foreground hover:text-foreground rounded-xl"
            >
              <RotateCcw size={13} />
              คืนค่าเริ่มต้น
            </Button>
          </div>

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
              type="button"
              size="sm"
              onClick={handleSave}
              className="gap-1.5 text-xs rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md"
            >
              <Check size={14} />
              บันทึกเวลา
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
