import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';
import { Eye, EyeOff, History, KeyRound } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { studentAuthService } from '@/services/studentAuthService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

const fields = ['รหัสผ่านปัจจุบัน', 'รหัสผ่านใหม่', 'ยืนยันรหัสผ่านใหม่'];
const expired = 'กรุณาเข้าสู่ระบบใหม่ก่อนเปลี่ยนรหัสผ่าน';

// Reauthenticate in memory so a failed check never replaces the portal session.
// Perform the change on the verified identity, even if another tab switches users.
async function changeStaff(id: string, email: string, current: string, next: string) {
  const auth = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'pbac-password-check' },
  }).auth;
  const check = await auth.signInWithPassword({ email, password: current });
  if (check.error) return check.error.code === 'invalid_credentials'
    ? 'รหัสผ่านปัจจุบันไม่ถูกต้อง' : 'ตรวจสอบรหัสผ่านไม่ได้ โปรดลองใหม่ภายหลัง';
  let changed = false;
  try {
    if (check.data.user.id !== id || !check.data.session || check.data.session.user.id !== id) return expired;
    const access = await supabase.rpc('staff_portal_access');
    if (access.error || !access.data || (access.data as { user_id?: string }).user_id !== id) return expired;
    const { error } = await auth.updateUser({ current_password: current, password: next });
    if (error) return error.code === 'weak_password' ? 'รหัสผ่านใหม่ไม่ผ่านเกณฑ์ความปลอดภัย' :
      'เปลี่ยนรหัสผ่านไม่ได้ โปรดตรวจสอบประวัติและลองใหม่';
    changed = true;
    return '';
  } finally {
    await auth.signOut({ scope: changed ? 'global' : 'local' }).catch(() => undefined);
  }
}

export default function SelfPassword() {
  const { user, role, signOut } = useAuth();
  const student = role === 'student';
  const saved = student ? studentAuthService.getSavedSession() : null;
  if (!user || !role || (student && (!saved?.token || saved.supportUntil || saved.student?.id !== user.id))) return null;
  return <PasswordDialog key={user.id} id={user.id} email={user.email || ''} student={student}
    token={saved?.token} signOut={signOut} />;
}

function PasswordDialog({ id, email, student, token, signOut }: {
  id: string; email: string; student: boolean; token?: string; signOut: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [history, setHistory] = useState<string[] | 'error'>();
  useEffect(() => {
    if (!open) return;
    let active = true;
    setHistory(undefined);
    void supabase.rpc('my_password_changes', student ? { _token: token } : {}).then(({ data, error }) => {
      if (active) setHistory(error || !data ? 'error' : data.map(row => row.changed_at));
    });
    return () => { active = false; };
  }, [open, student, token]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const form = e.currentTarget;
    const values = new FormData(form);
    const [old, next, confirm] = fields.map((_, i) => String(values.get('pass' + i) || ''));
    if (!old) return setError('กรุณากรอกรหัสผ่านปัจจุบัน');
    if (next !== next.trim() || Array.from(next).length < 8 || new TextEncoder().encode(next).length > 72)
      return setError('ใช้ 8 ตัวอักษรขึ้นไป ไม่เกิน 72 ไบต์ และไม่มีช่องว่างต้นหรือท้าย');
    if (next !== confirm) return setError('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน');
    if (next === old) return setError('กรุณาเลือกรหัสผ่านที่ต่างจากรหัสเดิม');
    lock.current = true;
    setBusy(true);
    setError('');
    setVisible([]);
    try {
      if (student) {
        const session = studentAuthService.getSavedSession();
        if (!session?.token || session.token !== token || session.supportUntil || session.student?.id !== id)
          return setError(expired);
        const result = await studentAuthService.changePassword(session.student.student_id, old, next);
        if (!result.success) return setError(result.error || expired);
      } else {
        const message = await changeStaff(id, email, old, next);
        if (message) return setError(message);
      }
      form.reset();
      setOpen(false);
      toast({ title: 'เปลี่ยนรหัสผ่านสำเร็จ', description: 'กรุณาเข้าสู่ระบบอีกครั้งด้วยรหัสผ่านใหม่' });
      await signOut();
      navigate(student ? '/student-login?changed=true' : '/login', { replace: true });
    } catch {
      setError('ยังยืนยันผลไม่ได้ โปรดตรวจสอบประวัติก่อนลองใหม่');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <Dialog open={open} onOpenChange={value => {
    if (!lock.current) { setOpen(value); setVisible([]); setError(''); }
  }}>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" className="min-h-11 rounded-xl gap-2">
        <KeyRound size={16}/>เปลี่ยนรหัสผ่าน
      </Button>
    </DialogTrigger>
    <DialogContent className="w-[94vw] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl">
      <DialogTitle>เปลี่ยนรหัสผ่านของฉัน</DialogTitle>
      <DialogDescription>ใช้รหัสใหม่อย่างน้อย 8 ตัวอักษร เมื่อบันทึกสำเร็จ ระบบจะขอให้ออกจากระบบทุกอุปกรณ์ รวมถึงเครื่องนี้</DialogDescription>
      <form onSubmit={submit} className="grid gap-4">
        {fields.map((label, i) => <div key={label}>
          <label className="text-sm font-medium" htmlFor={'pass'+i}>{label}</label>
          <div className="relative mt-1">
            <Input required disabled={busy} id={'pass'+i} name={'pass'+i} className="pr-12 h-11"
              autoComplete={i ? 'new-password' : 'current-password'} type={visible.includes(i) ? 'text' : 'password'}/>
            <button className="absolute inset-y-0 right-0 px-3" type="button" disabled={busy}
              aria-label={(visible.includes(i) ? 'ซ่อน' : 'แสดง')+label}
              onClick={() => setVisible(v => v.includes(i) ? v.filter(n => n !== i) : [...v,i])}>
              {visible.includes(i) ? <EyeOff size={18}/> : <Eye size={18}/>}
            </button>
          </div>
        </div>)}
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <Button className="min-h-11" disabled={busy}>{busy ? 'กำลังบันทึก…' : 'บันทึกรหัสผ่านใหม่'}</Button>
      </form>
      <details className="border-t pt-3 text-sm">
        <summary className="cursor-pointer"><History className="inline mr-2" size={16}/>ประวัติการเปลี่ยนรหัสผ่าน</summary>
        <p className="mt-2 text-muted-foreground">ล่าสุด 20 รายการ · เวลาไทย{student ? ' · เฉพาะการเปลี่ยนด้วยตนเอง' : ' · รวมการรีเซ็ต'}</p>
        {!history ? 'กำลังโหลด…' : history === 'error' ? 'โหลดประวัติไม่ได้' : history.length === 0 ?
          'ยังไม่มีประวัติ' : history.map((at,i) => <p className="pt-2" key={i}>
            {new Date(at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}
          </p>)}
      </details>
    </DialogContent>
  </Dialog>;
}
