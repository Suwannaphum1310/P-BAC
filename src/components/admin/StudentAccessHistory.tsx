import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type Event = {
  id: string;
  actor: string;
  actor_name: string;
  student_code: string;
  reason: string;
  opened_at: string;
  ended_at: string | null;
  expires_at: string;
};
const date = (iso: string) => new Date(iso).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

export function StudentAccessHistory({ student }: { student: string | null }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [events, setEvents] = useState<Event[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open) return;
    let stale = false;
    setEvents(undefined);
    setFailed(false);
    void supabase
      .rpc('student_access_history', { target: student, page_no: page })
      .then(({ data, error }) => {
        if (stale) return;
        if (error || !Array.isArray(data)) setFailed(true);
        else setEvents(data as Event[]);
      });
    return () => {
      stale = true;
    };
  }, [student, open, page]);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        setPage(0);
        setEvents(undefined);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="gap-2">
          <History size={16} />
          ประวัติการเข้าแทน{student ? '' : 'ทั้งหมด'}
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[95vw] max-w-2xl max-h-[85dvh] overflow-y-auto">
        <DialogTitle>ประวัติเจ้าหน้าที่เปิดบัญชีนักศึกษา</DialogTitle>
        <DialogDescription>เฉพาะการเข้าแทนตั้งแต่ติดตั้งระบบบันทึก · เวลาประเทศไทย</DialogDescription>
        {failed ? (
          <p role="alert">ไม่สามารถอ่านประวัติได้ กรุณาตรวจสอบสิทธิ์</p>
        ) : !events ? (
          <p role="status">กำลังโหลด…</p>
        ) : (
          events.length === 0 && <p>ยังไม่มีประวัติ</p>
        )}
        {events?.slice(0, 20).map((e) => (
          <article key={e.id} className="border-t pt-3 text-sm break-words space-y-1">
            <p className="font-semibold">
              {e.actor_name || 'เจ้าหน้าที่'} → {e.student_code}
            </p>
            <p className="text-xs text-muted-foreground">บัญชีผู้เปิด {e.actor}</p>
            <p>{e.reason}</p>
            <p>
              เริ่ม {date(e.opened_at)} · {e.ended_at ? 'สิ้นสุด' : 'หมดอายุ'}{' '}
              {date(e.ended_at || e.expires_at)}
            </p>
          </article>
        ))}
        <div className="flex justify-between items-center">
          <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>
            ก่อนหน้า
          </Button>
          หน้า {page + 1}
          <Button
            variant="outline"
            disabled={!events || events.length <= 20}
            onClick={() => setPage(page + 1)}
          >
            ถัดไป
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
