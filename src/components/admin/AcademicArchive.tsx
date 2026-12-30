import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

type Kind = 'students' | 'subjects';

export async function changeArchive(k: Kind, target: string, restore = false) {
  const { error } = await supabase.rpc('archive_academic', { k, target, restore });
  if (error) throw error;
}

export function AcademicArchive({ kind, reload }: { kind: Kind; reload: () => Promise<void> }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ['academic-archive', user?.id, kind],
    enabled: open,
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.from('academic_archive')
        .select('item,label,archived_at').eq('kind', kind).order('archived_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  async function restore(id: string, label: string) {
    if (!confirm('กู้คืน ' + label + ' พร้อมประวัติเดิมหรือไม่?')) return;
    setBusy(true);
    try {
      await changeArchive(kind, id, true);
      toast.success('กู้คืนแล้ว');
      await reload();
    } catch { toast.error('กู้คืนไม่ได้ กรุณาตรวจสอบสิทธิ์'); }
    finally { setBusy(false); }
  }
  return <details className="mb-4 rounded-xl border bg-card p-3" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">รายการเก็บถาวรและกู้คืน</summary>
    {query.isError ? 'โหลดรายการไม่ได้ กรุณาตรวจสอบการติดตั้งระบบ' :
      query.isPending ? 'กำลังโหลด…' : query.data.length === 0 ? 'ไม่มีรายการ' :
      query.data.map(row => <div key={row.item} className="mt-2 flex items-center justify-between gap-3 border-t py-2">
        <span>{row.label} · {new Date(row.archived_at).toLocaleDateString('th-TH')}</span>
        <button className="rounded-lg border p-2" disabled={busy}
          onClick={() => restore(row.item, row.label)}>กู้คืน</button>
      </div>)}
  </details>;
}

export function ArchiveImpact({ kind, id }: { kind: Kind; id: string }) {
  const { data, isError } = useQuery({
    queryKey: ['archive-impact', kind, id],
    gcTime: 0,
    retry: false,
    queryFn: async () => {
      const result = await supabase.rpc('academic_impact', { k: kind, target: id });
      if (result.error) throw result.error;
      return result.data;
    },
  });
  if (isError) return <p role="alert">ไม่สามารถตรวจสอบประวัติได้</p>;
  if (!data) return <p>กำลังตรวจสอบประวัติ…</p>;
  return <p className="text-sm">
    ระบบจะเก็บเกรด {data.grades} รายการและประวัติการเข้าเรียน {data.attendance} รายการไว้
    {kind === 'students' && ' และระงับการเข้าสู่ระบบจนกว่าจะกู้คืน'}
    {data.scheduled && <strong className="block">ยังเก็บถาวรไม่ได้ เพราะวิชาอยู่ในตารางปัจจุบัน</strong>}
  </p>;
}
