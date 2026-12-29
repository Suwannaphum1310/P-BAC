import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { duties, dutyLabels, levelLabels, managementDuties, resolveAccess, type Duty } from '@/utils/staffAccess';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export type Assignment = {level: string; duties: string[]};

export function StaffDuties({ id, name, value, refresh }: {
  id: string; name: string; value?: Assignment; refresh: () => Promise<void>;
}) {
  const current = resolveAccess('teacher', value)!;
  const [open, setOpen] = useState(false);
  const [manager, setManager] = useState(false);
  const [selected, setSelected] = useState<Duty[]>([]);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const { error } = await supabase.rpc('staff_set_assignment', {
        role_id: id, new_level: manager ? 'admin' : 'teacher', new_duties: selected,
      });
      if (error) throw error;
      await refresh();
      setOpen(false);
      toast.success('บันทึกหน้าที่แล้ว');
    } catch {
      toast.error('บันทึกไม่สำเร็จ โปรดตรวจสอบสิทธิ์และโหลดข้อมูลใหม่');
    } finally {
      setSaving(false);
    }
  }

  return <Dialog open={open} onOpenChange={next => {
    if (saving) return;
    if (next) { setManager(current.level === 'admin'); setSelected(current.duties); }
    setOpen(next);
  }}>
    <DialogTrigger asChild>
      <Button variant="outline" size="sm" className="mt-1 block text-xs">
        {levelLabels[current.level]} · จัดหน้าที่ ({current.duties.length})
      </Button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>มอบหมายหน้าที่ให้ {name}</DialogTitle>
        <DialogDescription>ทุกบัญชีบุคลากรมีตารางสอน เช็คชื่อ และบันทึกเกรดในวิชาที่ได้รับมอบหมาย</DialogDescription>
      </DialogHeader>
      <fieldset disabled={saving} className="space-y-3">
        <legend className="text-sm font-bold mb-2">ระดับสิทธิ์บุคลากร</legend>
        <div className="grid grid-cols-2 gap-2">
          {[false, true].map(flag => <Button key={String(flag)} aria-pressed={manager === flag}
            variant={manager === flag ? 'default' : 'outline'} onClick={() => {
              setManager(flag);
              if (!flag) setSelected(selected.filter(d => !managementDuties.includes(d)));
            }}>{flag ? 'Admin' : 'Teacher'}</Button>)}
        </div>
        <p className="text-sm text-muted-foreground">Admin เลือกงานบริหารเพิ่มได้เฉพาะที่ได้รับมอบหมาย เฉพาะ Super Admin จัดการสิทธิ์บัญชีเว็บไซต์ได้</p>
        {duties.map(d => {
          const management = managementDuties.includes(d);
          return <label key={d} className="flex gap-3 items-center text-sm border rounded-xl p-3">
            <input type="checkbox" className="size-4 accent-primary" disabled={management && !manager}
              checked={selected.includes(d)} onChange={e => setSelected(e.target.checked ? [...selected, d] : selected.filter(x => x !== d))} />
            <span>{dutyLabels[d]}
              {d === 'registrar' && <small className="block mt-1 text-muted-foreground">ดูเอกสารผู้สมัครและจัดการรหัสผ่านนักศึกษาได้</small>}
              {d === 'academic' && <small className="block mt-1 text-muted-foreground">แก้ไขเกรดและการเข้าเรียนได้ทุกชั้นเรียน</small>}
            </span>
            {management && <span className="ml-auto text-xs text-primary">Admin</span>}
          </label>;
        })}
      </fieldset>
      <Button disabled={saving} onClick={save}>{saving ? 'กำลังบันทึก…' : 'บันทึกหน้าที่'}</Button>
    </DialogContent>
  </Dialog>;
}
