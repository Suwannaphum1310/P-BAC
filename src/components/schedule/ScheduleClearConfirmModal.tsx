import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Trash2, ShieldCheck, Check } from 'lucide-react';
import { Department, ScheduleEntry, moveScheduleToTrash } from '@/services/scheduleService';
import { toast } from 'sonner';

interface ScheduleClearConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  department: Department | null;
  entries: ScheduleEntry[];
  onCleared: () => void;
}

export function ScheduleClearConfirmModal({
  open,
  onOpenChange,
  department,
  entries,
  onCleared,
}: ScheduleClearConfirmModalProps) {
  const isHvs = department?.code.includes('-HV') || department?.name.includes('ปวส');
  const [selectedLevel, setSelectedLevel] = useState(isHvs ? 'ปวส.1' : 'ปวช.1');
  const [isDeleting, setIsDeleting] = useState(false);

  const levelOptions = isHvs
    ? ['ปวส.1', 'ปวส.2', 'ปวส.']
    : ['ปวช.1', 'ปวช.2', 'ปวช.3', 'ปวช.'];

  const handleConfirmClear = async () => {
    if (!department) return;

    setIsDeleting(true);
    try {
      await moveScheduleToTrash(department, entries, selectedLevel);
      toast.success(
        `ลบตารางเรียน ${department.name} เรียบร้อยแล้ว (สำรองเก็บไว้ในถังขยะหมวดหมู่ "${selectedLevel}" สำเนาอยู่ในเบราว์เซอร์นี้)`
      );
      onCleared();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      toast.error('ล้างตารางไม่ได้ โปรดตรวจสอบประวัติเช็กชื่อและพื้นที่สำรองในเบราว์เซอร์');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6">
        <DialogHeader className="pb-3 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/25 flex items-center justify-center text-rose-500">
              <AlertTriangle size={20} />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                ยืนยันการลบตารางเรียนทั้งหมด
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                ล้างข้อมูลตารางเรียนของ {department?.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4 space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-sm">
              <ShieldCheck size={16} className="text-emerald-600 dark:text-emerald-400" />
              <span>ข้อมูลจะไม่สูญหาย! ระบบจะสำรองเก็บในถังขยะอัตโนมัติ</span>
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">
              เมื่อกดลบ ข้อมูลตารางทั้งหมดจำนวน <strong>{entries.length} คาบเรียน</strong> จะถูกย้ายไปเก็บไว้ใน <strong>"ถังขยะตารางเรียน"</strong> ในเบราว์เซอร์นี้เท่านั้น คาบที่มีประวัติเช็กชื่อจะลบไม่ได้
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">
              ระบุหมวดหมู่ชั้นของตารางที่ลบ (สำหรับแสดงในถังขยะ)
            </Label>
            <select
              value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 "
            >
              {levelOptions.map(lvl => (
                <option key={lvl} value={lvl}>
                  ระดับชั้น {lvl} ({department?.name})
                </option>
              ))}
            </select>
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-border/40 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => onOpenChange(false)}
            className="text-xs rounded-xl"
          >
            ยกเลิก
          </Button>
          <Button
            type="button"
            disabled={isDeleting}
            onClick={handleConfirmClear}
            className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl gap-1.5 shadow-md"
          >
            <Trash2 size={14} />
            {isDeleting ? 'กำลังลบและสำรองข้อมูล...' : 'ยืนยันลบและส่งไปถังขยะ'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
