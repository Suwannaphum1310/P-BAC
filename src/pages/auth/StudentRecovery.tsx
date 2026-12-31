import { useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { withBase } from '@/utils/basePath';

type Props = { code?: string; studentId?: string };

export default function StudentRecovery({ code, studentId }: Props) {
  const [step, setStep] = useState<'request' | 'sent' | 'reset' | 'done'>(code ? 'reset' : 'request');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = (next: typeof step) => { setError(''); setStep(next); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? '');
    setError('');
    setBusy(true);
    try {
      if (step === 'request') {
        const { error, data: result } = await supabase.functions.invoke('student-recovery', {
          body: { studentId: field('studentId').trim(), email: field('email').trim() },
        });
        if (error || !result?.accepted) throw new Error();
        change('sent');
      } else {
        const password = field('password');
        if (password.trim() !== password || Array.from(password).length < 8 || new TextEncoder().encode(password).length > 72)
          return setError('ใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร ไม่เกิน 72 ไบต์ และไม่มีช่องว่างหัวท้าย');
        if (password !== field('confirm')) return setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
        const token = (code || field('token')).trim().toLowerCase();
        if (!/^[a-f0-9]{32}$/.test(token)) return setError('กรุณาตรวจสอบรหัสกู้คืน 32 ตัวอักษร');
        const { data: ok, error } = await supabase.rpc('redeem_student_recovery', { _code: token, _new_password: password });
        if (error) throw error;
        if (!ok) return setError('รหัสกู้คืนไม่ถูกต้อง หมดอายุ หรือใช้แล้ว กรุณาขอใหม่');
        change('done');
      }
    } catch {
      setError('ระบบกู้รหัสผ่านไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลังหรือติดต่อฝ่ายทะเบียน');
    } finally { setBusy(false); }
  }

  if (code === 'invalid') return <div className="space-y-3">
    <p role="alert">ลิงก์กู้รหัสผ่านไม่ถูกต้อง กรุณาเปิดลิงก์ล่าสุดหรือขอลิงก์ใหม่</p>
    <a className="block underline" href={withBase('/student-login/')}>กลับหน้าเข้าสู่ระบบ</a>
  </div>;

  if (step === 'done') return <div className="space-y-4">
    <p role="status">เปลี่ยนรหัสผ่านสำเร็จแล้ว กรุณาเข้าสู่ระบบด้วยรหัสใหม่</p>
    <Button asChild><a href={withBase('/student-login/')}>เข้าสู่ระบบนักศึกษา</a></Button>
  </div>;

  return <div className="space-y-4 text-sm">
    {step === 'sent' ? <p role="status">หากข้อมูลตรงกับบัญชีที่รับอีเมลได้ ระบบจะส่งลิงก์อายุ 15 นาทีให้คุณ กรุณาตรวจจดหมายขยะด้วย รออย่างน้อย 1 นาทีก่อนขอใหม่</p> :
      <form key={step} onSubmit={submit} className="space-y-4">
        {step === 'request' ? <>
          <Label className="block">รหัสนักศึกษา<Input className="mt-2" name="studentId" defaultValue={studentId} maxLength={80} required /></Label>
          <Label className="block">อีเมลที่ลงทะเบียน<Input className="mt-2" name="email" type="email" autoComplete="email" maxLength={254} required /></Label>
        </> : <>
          <p>รหัสกู้คืนมีอายุ 15 นาที ใช้ได้ครั้งเดียว เมื่อเปลี่ยนรหัสผ่านแล้วทุกอุปกรณ์จะต้องเข้าสู่ระบบใหม่</p>
          {!code && <Label className="block">รหัสกู้คืนจากอีเมลหรือฝ่ายทะเบียน<Input className="mt-2" name="token" autoComplete="one-time-code" required /></Label>}
          <Label className="block">รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)<Input className="mt-2" name="password" type="password" autoComplete="new-password" minLength={8} required /></Label>
          <Label className="block">ยืนยันรหัสผ่านใหม่<Input className="mt-2" name="confirm" type="password" autoComplete="new-password" required /></Label>
        </>}
        {error && <p role="alert" className="text-red-800 dark:text-red-300">{error}</p>}
        <Button className="w-full" disabled={busy}>{busy ? 'กำลังดำเนินการ…' : step === 'request' ? 'ส่งลิงก์ตั้งรหัสผ่าน' : 'บันทึกรหัสผ่านใหม่'}</Button>
      </form>}
    {!code && step !== 'reset' && <>
      <p>ไม่มีอีเมล ใช้อีเมลร่วมกัน หรือรับลิงก์ไม่ได้ ให้ยืนยันตัวตนกับฝ่ายทะเบียนเพื่อขอรหัสกู้คืน</p>
      <Button variant="outline" className="w-full" disabled={busy} onClick={() => change('reset')}>มีรหัสกู้คืนแล้ว</Button>
    </>}
    {code ? <a className="block underline" href={withBase('/student-login/')}>กลับหน้าเข้าสู่ระบบเพื่อขอลิงก์ใหม่</a> :
      step !== 'request' && <Button variant="link" disabled={busy} onClick={() => change('request')}>กลับไปขอลิงก์ใหม่</Button>}
  </div>;
}
