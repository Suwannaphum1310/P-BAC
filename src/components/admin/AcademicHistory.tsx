import { useEffect, useRef, useState } from 'react';
import { History } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';

type Event = Database['public']['Functions']['academic_history']['Returns'][number];
type Props = { student: string; scope: string; label: string } & (
  { kind: 'grades'; year: number; term: number } | { kind: 'attendance'; month: string }
);

const statuses: Record<string, string> = { present: 'มาเรียน', late: 'มาสาย', absent: 'ขาดเรียน', excused: 'ลา' };
const actions: Record<string, string> = { INSERT: 'เพิ่ม', UPDATE: 'แก้ไข', DELETE: 'ลบ' };

function describe(value: Json) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'ไม่มีรายการ';
  if (typeof value.status === 'string') return statuses[value.status] ?? value.status;
  return `คะแนน ${value.score ?? '-'}/${value.max_score ?? '-'} · เกรด ${value.grade_letter ?? '-'} · หน่วยกิต ${value.credits ?? '-'} · คุณลักษณะ ${value.conduct ?? '-'} · วิเคราะห์ ${value.analysis ?? '-'}`;
}

function HistoryList(props: Props) {
  const [rows, setRows] = useState<Event[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(true);
  const request = useRef(0);
  async function load() {
    const seq = ++request.current;
    setBusy(true);
    setFailed(false);
    try {
      const { data, error } = await supabase.rpc('academic_history', {
        p_kind: props.kind, p_student: props.student, p_scope: props.scope,
        ...(props.kind === 'grades' ? { p_year: props.year, p_term: props.term } : { p_month: props.month + '-01' }),
        p_before: rows[rows.length - 1]?.event_id,
      });
      if (seq !== request.current) return;
      if (error || !data) throw error;
      setRows(prev => [...prev, ...data]);
      setMore(data.length === 30);
    } catch {
      if (seq === request.current) setFailed(true);
    } finally {
      if (seq === request.current) setBusy(false);
    }
  }
  useEffect(() => { void load(); }, []);
  return (
    <div className="max-h-[60dvh] overflow-y-auto text-sm">
      {!busy && !failed && !rows.length && <p>ยังไม่มีประวัติที่ดูได้ในช่วงนี้</p>}
      {rows.map(row => (
        <div key={row.event_id} className="space-y-1 border-b py-3">
          <div className="font-semibold">{actions[row.operation]} · {row.editor}</div>
          <div className="text-xs text-muted-foreground">
            {new Date(row.changed_at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}
            {row.class_day && ' · วันเรียน ' + row.class_day}
          </div>
          <p>เดิม — {describe(row.previous_value)}</p>
          <p>ใหม่ — {describe(row.next_value)}</p>
        </div>
      ))}
      {failed && <p role="alert">โหลดประวัติไม่สำเร็จ</p>}
      {more && <Button className="mt-3" variant="outline" disabled={busy} onClick={load}>
        {busy ? 'กำลังโหลด…' : failed ? 'ลองอีกครั้ง' : 'ดูรายการก่อนหน้า'}
      </Button>}
    </div>
  );
}

export default function AcademicHistory(props: Props) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1 py-1.5 text-xs font-medium text-foreground hover:underline">
          <History size={14} /> ประวัติ
        </button>
      </DialogTrigger>
      <DialogContent className="w-[94vw] rounded-xl">
        <DialogHeader>
          <DialogTitle>ประวัติการแก้ไข</DialogTitle>
          <DialogDescription>{props.label} · {props.kind === 'grades' ? `ภาคเรียน ${props.term}/${props.year}` : props.month}</DialogDescription>
        </DialogHeader>
        <HistoryList {...props} />
      </DialogContent>
    </Dialog>
  );
}
