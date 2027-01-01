import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History, UserPlus } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { generateStudentPassword } from '@/services/studentAuthService';
import { teacherAuthService } from '@/services/teacherAuthService';
import { useAuth } from '@/contexts/AuthContext';
import { RosterImport } from './RosterImport';

type Account = { id: string; name: string; code: string | null; status: string; must_change: boolean };
const operations = {
  create: 'สร้างบัญชี', import: 'นำเข้าจาก Excel', suspend: 'ระงับบัญชี',
  activate: 'เปิดใช้งาน', reset_password: 'รีเซ็ตรหัสผ่าน',
};
type Entry = { event_id: string; actor_name: string; target_name: string; occurred_at: string;
  operation: keyof typeof operations; outcome: 'success' | 'failed' | 'pending' };

export function AccountHistory() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const { user } = useAuth();
  const log = useQuery({
    queryKey: ['teacher-account-history', user?.id, page, open],
    enabled: open, gcTime: 0, retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('teacher_account_history', { page_no: page });
      if (error || !Array.isArray(data)) throw new Error();
      return data as Entry[];
    },
  });
  return <Dialog open={open} onOpenChange={v => { setPage(0); setOpen(v); }}>
    <DialogTrigger asChild><Button variant="outline"><History size={16}/>ประวัติบัญชีครู</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto w-[94vw] max-w-xl">
      <DialogTitle>ประวัติบัญชีครู</DialogTitle>
      <DialogDescription>ฝ่ายบุคลากรเห็นเฉพาะรายการของตนเอง · เวลาไทย</DialogDescription>
      {log.isError ? <p role="alert">ไม่สามารถอ่านประวัติได้</p> : log.isPending ? <p>กำลังโหลด…</p> :
        !log.data.length ? <p>ยังไม่มีรายการ</p> : log.data.slice(0,20).map(e =>
          <article className="border-t pt-3 text-sm break-words" key={e.event_id}>
            <strong>{operations[e.operation]} · {e.target_name}</strong>
            <p>{e.actor_name} · {new Date(e.occurred_at).toLocaleString('th-TH',{ timeZone: 'Asia/Bangkok' })}</p>
            <p>{({ success: 'สำเร็จ', failed: 'ไม่สำเร็จ', pending: 'รอยืนยันผลจากระบบบัญชี' })[e.outcome]}</p>
          </article>)}
      <div className="flex justify-between items-center">
        <Button disabled={!page} onClick={() => setPage(page-1)}>ก่อนหน้า</Button>
        หน้า {page+1}
        <Button disabled={!log.data || log.data.length<=20} onClick={() => setPage(page+1)}>ถัดไป</Button>
      </div>
    </DialogContent>
  </Dialog>;
}

export function PersonnelAccounts() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState<{ name: string; pass: string }>();
  const directory = useQuery({
    queryKey: ['personnel-directory',user?.id], gcTime: 0, retry: false,
    queryFn: async () => {
      const [accounts, departments] = await Promise.all([
        supabase.rpc('personnel_directory'),
        supabase.from('departments').select('id,name,code').order('name'),
      ]);
      if (accounts.error || departments.error || !Array.isArray(accounts.data)) throw new Error();
      return { rows: accounts.data as Account[], departments: departments.data };
    },
  });
  const refresh = async () => { await directory.refetch(); };
  const run = async (job: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { await job(); } catch {
      setError('ยังไม่ยืนยันผล กรุณาตรวจประวัติและสิทธิ์ก่อนลองใหม่');
    } finally {
      await refresh();
      setBusy(false);
      lock.current = false;
    }
  };
  const rows = directory.data?.rows.filter(a => (a.name+' '+(a.code || '')).toLowerCase().includes(search.trim().toLowerCase()));
  return <AdminLayout title="บัญชีครู">
    <section className="bg-card border rounded-2xl p-4 md:p-6 space-y-4">
      <h1 className="font-bold text-xl">จัดการบัญชีครูผู้สอน</h1>
      <p className="text-sm text-muted-foreground">เฉพาะครูผู้สอน · การเปิดบัญชีที่ถูกระงับและการมอบหมายหน้าที่ต้องให้ Super Admin ดำเนินการ</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !directory.data} onClick={() => { setCreating(true); setError(''); }}><UserPlus size={16}/>เพิ่มครู</Button>
        <RosterImport kind="teacher" refresh={refresh}/>
        <AccountHistory/>
      </div>
      <Input aria-label="ค้นหาครู" placeholder="ค้นหาชื่อหรือรหัสบุคลากร" value={search} onChange={e=>setSearch(e.target.value)}/>
      {!creating && error && <p role="alert">{error}</p>}
      {directory.isError ? <Button variant="outline" onClick={refresh}>โหลดรายชื่ออีกครั้ง</Button> :
        directory.isPending ? <p>กำลังโหลด…</p> : !rows?.length ? <p>ไม่พบครูที่จัดการได้</p> :
        rows.map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="min-w-0 break-words"><strong>{a.name}</strong>
            <p className="text-sm text-muted-foreground">{a.code} · {a.status !== 'active' ? 'ระงับแล้ว' : a.must_change ? 'รอเปลี่ยนรหัสผ่าน' : 'ใช้งานอยู่'}</p>
          </div>
          {a.status === 'active' && <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={()=>{
              if (window.confirm('รีเซ็ตรหัสผ่านของ '+a.name+' และบังคับเปลี่ยนเมื่อเข้าสู่ระบบ?')) void run(async()=>{
                const pass = generateStudentPassword()+'Aa!';
                await teacherAuthService.resetPassword(a.id,pass);
                setResult({ name:a.name, pass });
              });
            }}>รีเซ็ตรหัสผ่าน</Button>
            <Button variant="destructive" disabled={busy} onClick={()=>{
              if (window.confirm('ระงับบัญชี '+a.name+'? เปิดอีกครั้งได้โดย Super Admin เท่านั้น')) void run(async()=>{
                await teacherAuthService.setAccountStatus(a.id,'inactive');
              });
            }}>ระงับบัญชี</Button>
          </div>}
        </article>)}
    </section>
    <Dialog open={creating} onOpenChange={v=>{if(!busy)setCreating(v);}}>
      <DialogContent className="w-[94vw] max-h-[90dvh] overflow-y-auto">
        <DialogTitle>เพิ่มครูผู้สอน</DialogTitle>
        <DialogDescription>ระบบจะสุ่มรหัสชั่วคราวและแสดงเพียงครั้งเดียว</DialogDescription>
        <form className="space-y-4" onSubmit={e=>{
          e.preventDefault();
          const form=new FormData(e.currentTarget);
          const field=(k:string)=>String(form.get(k)||'').trim();
          void run(async()=>{
            const created=await teacherAuthService.createOrAssignAccount({
              fullName:field('name'),employeeCode:field('code'),email:field('email'),
              departmentId:field('department'),password:generateStudentPassword()+'Aa!',
            });
            setCreating(false);
            setResult({name:created.email,pass:created.password});
          });
        }}>
          <label className="block">รหัสบุคลากร<Input required name="code" maxLength={40}/></label>
          <label className="block">ชื่อและนามสกุล<Input required name="name" maxLength={201}/></label>
          <label className="block">อีเมลครู<Input required name="email" type="email" autoComplete="off"/></label>
          <label className="block">สาขาวิชา<select className="block w-full bg-background rounded-md border p-2" name="department" required>
            <option value="">เลือกสาขาวิชา</option>
            {directory.data?.departments.map(d=><option value={d.id} key={d.id}>{d.name} ({d.code})</option>)}
          </select></label>
          {error && <p role="alert">{error}</p>}
          <Button disabled={busy} type="submit">{busy?'กำลังบันทึก…':'สร้างบัญชีครู'}</Button>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={!!result} onOpenChange={v=>{if(!v)setResult(undefined);}}>
      <DialogContent className="w-[94vw] break-words">
        <DialogTitle>รหัสผ่านชั่วคราวของ {result?.name}</DialogTitle>
        <DialogDescription>ส่งให้เจ้าของบัญชีเป็นการส่วนตัวก่อนปิด ครูต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งแรก</DialogDescription>
        <code className="select-all break-all">{result?.pass}</code>
      </DialogContent>
    </Dialog>
  </AdminLayout>;
}
