import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Sparkles, Layers, Clock, Calendar, CheckCircle2 } from 'lucide-react';
import {
  TimeSlotConfig,
  getScheduleTimeSlots,
  saveScheduleTimeSlots,
  getScheduleDays,
  saveScheduleDays,
} from '@/services/scheduleService';
import { toast } from 'sonner';

interface ScheduleAddRowModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: (newDays: string[], newSlots: TimeSlotConfig[]) => void;
}

export function ScheduleAddRowModal({ open, onOpenChange, onAdded }: ScheduleAddRowModalProps) {
  const [actionType, setActionType] = useState<'row' | 'period'>('row');

  // Row state
  const [dayName, setDayName] = useState('เสาร์');
  const [customDayInput, setCustomDayInput] = useState('');
  const [generationMode, setGenerationMode] = useState<'auto' | 'custom'>('auto');
  const [customSlotCount, setCustomSlotCount] = useState<number>(4);

  // Period state (add period after period 8)
  const currentSlots = getScheduleTimeSlots();
  const numericPeriods = currentSlots
    .map(s => (typeof s.period === 'number' ? s.period : 0))
    .filter(n => n > 0);
  const nextPeriodNumber = numericPeriods.length > 0 ? Math.max(...numericPeriods) + 1 : 9;

  const [newPeriodLabel, setNewPeriodLabel] = useState(`คาบ ${nextPeriodNumber}`);
  const [newPeriodTime, setNewPeriodTime] = useState('15:20 - 16:10');

  const presetDays = ['เสาร์', 'อาทิตย์', 'วันเสาร์', 'วันอาทิตย์', 'วันหยุด / กิจกรรม', 'คาบพิเศษ'];

  const handleSubmit = () => {
    if (actionType === 'row') {
      const targetDay = (customDayInput.trim() || dayName).replace(/^วัน/, '').trim();
      if (!targetDay) {
        toast.error('กรุณาระบุชื่อวันหรือชื่อแถวที่ต้องการเพิ่ม');
        return;
      }

      const currentDays = getScheduleDays();
      if (currentDays.includes(targetDay)) {
        toast.error(`มีแถววัน "${targetDay}" อยู่ในตารางแล้ว`);
        return;
      }

      const nextDays = [...currentDays, targetDay];
      saveScheduleDays(nextDays);

      if (generationMode === 'auto') {
        toast.success(`เพิ่มแถว "${targetDay}" พร้อมสร้างช่องอัตโนมัติเต็มแถวเรียบร้อยแล้ว (${currentSlots.length} ช่อง)`);
      } else {
        toast.success(`เพิ่มแถว "${targetDay}" พร้อมสร้างช่องตาราง ${customSlotCount} ช่องเรียบร้อยแล้ว`);
      }

      onAdded(nextDays, currentSlots);
      onOpenChange(false);
      setCustomDayInput('');
    } else {
      // Add period column after period 8
      if (!newPeriodLabel.trim()) {
        toast.error('กรุณาระบุชื่อคาบเรียน');
        return;
      }

      const newSlot: TimeSlotConfig = {
        period: nextPeriodNumber,
        time: newPeriodTime.trim() || '15:20 - 16:10',
        label: newPeriodLabel.trim(),
      };

      const nextSlots = [...currentSlots, newSlot];
      saveScheduleTimeSlots(nextSlots);

      toast.success(`เพิ่มช่อง ${newPeriodLabel} (${newSlot.time}) ต่อท้ายตารางเรียบร้อยแล้ว ทุกแถววันจะขยายความยาวอัตโนมัติ`);
      onAdded(getScheduleDays(), nextSlots);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl bg-card/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6">
        <DialogHeader className="pb-3 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 dark:bg-primary/20 border border-primary/25 flex items-center justify-center text-primary">
              <Plus size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                เพิ่มช่องและแถวตารางเรียน (Add Row / Period)
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                เลือกเพิ่มแถววันใหม่พร้อมสร้างช่องอัตโนมัติ หรือเพิ่มคาบเรียนต่อท้ายตาราง
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4 space-y-5">
          {/* Action Type Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setActionType('row')}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                actionType === 'row'
                  ? 'border-primary bg-primary/10 dark:bg-primary/20 text-foreground ring-2 ring-primary/20 shadow-xs'
                  : 'border-border/70 bg-background/50 hover:bg-muted text-muted-foreground'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-foreground">
                <Calendar size={16} className="text-primary" />
                <span>เพิ่มแถววันใหม่ (แนวนอน)</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                สร้างแถวยาวๆ ด้านล่าง เช่น วันเสาร์, อาทิตย์
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActionType('period')}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                actionType === 'period'
                  ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/20 text-foreground ring-2 ring-amber-500/20 shadow-xs'
                  : 'border-border/70 bg-background/50 hover:bg-muted text-muted-foreground'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-foreground">
                <Clock size={16} className="text-amber-500" />
                <span>เพิ่มคาบต่อท้าย (แนวตั้ง)</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                ขยายตารางต่อจาก คาบ 8 เช่น คาบ 9, คาบ 10
              </p>
            </button>
          </div>

          {actionType === 'row' ? (
            <div className="space-y-4">
              {/* Day Selection */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-foreground">เลือกชื่อวัน หรือระบุชื่อแถว</Label>
                <div className="flex flex-wrap gap-1.5">
                  {presetDays.map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDayName(preset);
                        setCustomDayInput('');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        dayName === preset && !customDayInput
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'bg-muted/70 hover:bg-muted text-foreground border border-border/70'
                      }`}
                    >
                      วัน{preset.replace(/^วัน/, '')}
                    </button>
                  ))}
                </div>
                <Input
                  value={customDayInput}
                  onChange={e => setCustomDayInput(e.target.value)}
                  placeholder="หรือพิมพ์ชื่อแถวเอง เช่น วันเสาร์ (ภาคพิเศษ), กิจกรรมชุมนุม"
                  className="h-10 text-xs rounded-xl mt-2 "
                />
              </div>

              {/* Slot Generation Mode */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3 ">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-500" />
                  <span>รูปแบบการสร้างช่องตารางเรียน</span>
                </Label>

                <RadioGroup
                  value={generationMode}
                  onValueChange={val => setGenerationMode(val as 'auto' | 'custom')}
                  className="space-y-2"
                >
                  <label
                    htmlFor="mode-auto"
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                      generationMode === 'auto'
                        ? 'border-primary bg-primary/5 dark:bg-primary/10'
                        : 'border-border/60 bg-background'
                    }`}
                  >
                    <RadioGroupItem value="auto" id="mode-auto" className="mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <span>สร้างช่องอัตโนมัติเต็มแถวยาวๆ (แนะนำ)</span>
                        <span className="text-[10px] bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded-md">Auto</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-normal">
                        ระบบจะสร้างช่องตารางยาวตลอดแนวให้ครบทุกคาบ ({currentSlots.length} คาบ) ทันที มีปุ่ม + เพิ่มวิชา ในทุกช่องแบบอัตโนมัติ
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="mode-custom"
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                      generationMode === 'custom'
                        ? 'border-primary bg-primary/5 dark:bg-primary/10'
                        : 'border-border/60 bg-background'
                    }`}
                  >
                    <RadioGroupItem value="custom" id="mode-custom" className="mt-0.5" />
                    <div className="space-y-1 w-full">
                      <div className="text-xs font-bold text-foreground">
                        เลือกจำนวนช่องเอง (Custom Slots)
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-normal">
                        ระบุจำนวนช่องที่ต้องการให้สร้างในแถวนี้
                      </p>
                      {generationMode === 'custom' && (
                        <div className="pt-2 flex items-center gap-2">
                          {[1, 2, 4, 6, 8].map(count => (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setCustomSlotCount(count)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                customSlotCount === count
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted hover:bg-muted/80 text-foreground'
                              }`}
                            >
                              {count} ช่อง
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </label>
                </RadioGroup>
              </div>
            </div>
          ) : (
            /* Period Expansion: add column after period 8 */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs">
                <div className="font-bold mb-1 flex items-center gap-1.5">
                  <Clock size={14} /> เพิ่มช่องคาบเรียนต่อท้ายตาราง (ปัจจุบันสิ้นสุดที่ คาบ {nextPeriodNumber - 1})
                </div>
                <p className="text-[11px] opacity-90">
                  เมื่อเพิ่มแล้ว คอลัมน์คาบเรียนใหม่จะปรากฏต่อท้ายตาราง และทุกแถววันจะขยายความยาวรองรับช่องวิชาใหม่โดยอัตโนมัติ
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">ชื่อคาบเรียน</Label>
                  <Input
                    value={newPeriodLabel}
                    onChange={e => setNewPeriodLabel(e.target.value)}
                    placeholder={`เช่น คาบ ${nextPeriodNumber}, คาบกิจกรรม`}
                    className="h-10 text-xs font-bold rounded-xl "
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">ช่วงเวลา (เวลาเริ่มต้น - สิ้นสุด)</Label>
                  <Input
                    value={newPeriodTime}
                    onChange={e => setNewPeriodTime(e.target.value)}
                    placeholder="เช่น 15:20 - 16:10"
                    className="h-10 text-xs font-mono rounded-xl "
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="pt-3 border-t border-border/40 flex items-center justify-end gap-2">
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
            onClick={handleSubmit}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl gap-1.5 shadow-md"
          >
            <CheckCircle2 size={15} />
            {actionType === 'row' ? 'ยืนยันสร้างแถวใหม่' : 'ยืนยันเพิ่มคาบเรียน'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
