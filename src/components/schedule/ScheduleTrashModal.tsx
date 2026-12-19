import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trash2, RotateCcw, AlertTriangle, Clock, Layers, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  ScheduleTrashItem,
  getScheduleTrash,
  restoreScheduleFromTrash,
  deleteScheduleTrashItemPermanently,
  clearAllScheduleTrash,
  onScheduleTrashChanged,
} from '@/services/scheduleService';
import { toast } from 'sonner';

interface ScheduleTrashModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRestored: () => void;
}

export function ScheduleTrashModal({ open, onOpenChange, onRestored }: ScheduleTrashModalProps) {
  const [trashList, setTrashList] = useState<ScheduleTrashItem[]>([]);
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    if (open) {
      setTrashList(getScheduleTrash());
    }
  }, [open]);

  useEffect(() => {
    const unsub = onScheduleTrashChanged(list => setTrashList(list));
    return unsub;
  }, []);

  const handleRestore = async (item: ScheduleTrashItem) => {
    if (!confirm(`ต้องการกู้คืนตารางเรียน "${item.department_name}" (${item.level}) กลับคืนมาหรือไม่?`)) {
      return;
    }

    setIsRestoring(true);
    try {
      await restoreScheduleFromTrash(item.id);
      toast.success(`กู้คืนตารางเรียน ${item.department_name} สำเร็จเรียบร้อยแล้ว (${item.entry_count} คาบ)`);
      onRestored();
      setTrashList(getScheduleTrash());
    } catch (err) {
      console.error(err);
      toast.error('เกิดข้อผิดพลาดในการกู้คืนตาราง');
    } finally {
      setIsRestoring(false);
    }
  };

  const handlePermanentDelete = (id: string, name: string) => {
    if (confirm(`ต้องการลบตาราง "${name}" ออกจากถังขยะอย่างถาวรหรือไม่? ไม่สามารถกู้คืนได้อีก`)) {
      deleteScheduleTrashItemPermanently(id);
      toast.info('ลบออกจากถังขยะถาวรเรียบร้อย');
      setTrashList(getScheduleTrash());
    }
  };

  const handleClearAll = () => {
    if (trashList.length === 0) return;
    if (confirm('ต้องการล้างถังขยะตารางเรียนทั้งหมดหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้')) {
      clearAllScheduleTrash();
      toast.info('ล้างถังขยะตารางเรียนทั้งหมดเรียบร้อย');
      setTrashList([]);
    }
  };

  // Filter items by level category
  const filteredList = trashList.filter(item => {
    if (levelFilter === 'all') return true;
    if (levelFilter === 'pvc') return item.level.includes('ปวช');
    if (levelFilter === 'hvs') return item.level.includes('ปวส');
    return item.level === levelFilter;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl bg-card/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 rounded-3xl shadow-2xl p-6 max-h-[85vh] flex flex-col">
        <DialogHeader className="pb-3 border-b border-border/40 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/25 flex items-center justify-center text-rose-500">
                <Trash2 size={20} />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
                  <span>ถังขยะตารางเรียน (Schedule Trash Bin)</span>
                  <Badge variant="secondary" className="text-xs">
                    {trashList.length} รายการ
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  ตารางเรียนที่ถูกลบจะถูกสำรองไว้ที่นี่โดยแยกตามหมวดหมู่ระดับชั้น และสามารถกู้คืนกลับมาได้ตลอดเวลา
                </DialogDescription>
              </div>
            </div>

            {trashList.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1 rounded-xl"
              >
                <Trash2 size={13} /> ล้างถังขยะทั้งหมด
              </Button>
            )}
          </div>
        </DialogHeader>

        {/* Level Category Filters */}
        <div className="pt-3 pb-1 shrink-0">
          <Tabs value={levelFilter} onValueChange={setLevelFilter}>
            <TabsList className="bg-muted/60 p-1 rounded-xl max-w-full overflow-x-auto flex gap-1 h-auto ">
              <TabsTrigger value="all" className="rounded-lg text-xs py-1.5 px-3">
                ทั้งหมด ({trashList.length})
              </TabsTrigger>
              <TabsTrigger value="pvc" className="rounded-lg text-xs py-1.5 px-3">
                ปวช. ทั้งหมด ({trashList.filter(i => i.level.includes('ปวช')).length})
              </TabsTrigger>
              <TabsTrigger value="ปวช.1" className="rounded-lg text-xs py-1.5 px-3">
                ปวช.1 ({trashList.filter(i => i.level === 'ปวช.1').length})
              </TabsTrigger>
              <TabsTrigger value="ปวช.2" className="rounded-lg text-xs py-1.5 px-3">
                ปวช.2 ({trashList.filter(i => i.level === 'ปวช.2').length})
              </TabsTrigger>
              <TabsTrigger value="ปวช.3" className="rounded-lg text-xs py-1.5 px-3">
                ปวช.3 ({trashList.filter(i => i.level === 'ปวช.3').length})
              </TabsTrigger>
              <TabsTrigger value="hvs" className="rounded-lg text-xs py-1.5 px-3">
                ปวส. ทั้งหมด ({trashList.filter(i => i.level.includes('ปวส')).length})
              </TabsTrigger>
              <TabsTrigger value="ปวส.1" className="rounded-lg text-xs py-1.5 px-3">
                ปวส.1 ({trashList.filter(i => i.level === 'ปวส.1').length})
              </TabsTrigger>
              <TabsTrigger value="ปวส.2" className="rounded-lg text-xs py-1.5 px-3">
                ปวส.2 ({trashList.filter(i => i.level === 'ปวส.2').length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Trash Items List */}
        <div className="py-3 space-y-3 overflow-y-auto flex-1 pr-1">
          {filteredList.length === 0 ? (
            <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-border/80 text-muted-foreground space-y-2 ">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500/50" />
              <p className="text-sm font-semibold text-foreground">ไม่มีตารางเรียนในถังขยะ</p>
              <p className="text-xs opacity-75">
                เมื่อคุณกด "ลบตารางทั้งหมด" ในหน้าจัดตาราง ระบบจะสำรองข้อมูลมาเก็บไว้ที่นี่โดยอัตโนมัติ
              </p>
            </div>
          ) : (
            filteredList.map(item => {
              const dateStr = new Date(item.deleted_at).toLocaleString('th-TH', {
                dateStyle: 'medium',
                timeStyle: 'short',
              });

              // Unique subject names summary
              const uniqueSubjects = Array.from(
                new Set(item.entries.map(e => e.subject_name).filter(Boolean))
              ).slice(0, 4);

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-background border border-border/80 hover:border-primary/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs "
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-foreground">
                        {item.department_name}
                      </span>
                      <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold">
                        หมวดหมู่: {item.level}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">
                        {item.entry_count} คาบเรียน
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Clock size={12} className="text-rose-500" /> ลบเมื่อ: {dateStr}
                      </span>
                      {item.reason && <span className="truncate italic">• {item.reason}</span>}
                    </div>

                    {uniqueSubjects.length > 0 && (
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="font-medium text-foreground">รายวิชาตัวอย่าง:</span>
                        {uniqueSubjects.map((sub, sIdx) => (
                          <span
                            key={sIdx}
                            className="bg-muted px-2 py-0.5 rounded-md text-[10px]"
                          >
                            {sub}
                          </span>
                        ))}
                        {item.entries.length > uniqueSubjects.length && (
                          <span className="text-[10px] opacity-75">และวิชาอื่นๆ อีก...</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isRestoring}
                      onClick={() => handleRestore(item)}
                      className="h-9 px-4 text-xs rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5 shadow-sm"
                    >
                      <RotateCcw size={13} /> กู้คืนตารางนี้
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handlePermanentDelete(item.id, item.department_name)}
                      className="h-9 px-3 text-xs rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-500/20"
                      title="ลบถาวร"
                    >
                      <Trash2 size={13} /> ลบถาวร
                    </Button>
                  </div>
                </div>
              );
            })
          )}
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
