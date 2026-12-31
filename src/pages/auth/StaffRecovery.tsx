import { useEffect, useState, type FormEvent } from 'react';
import { createClient } from '@supabase/supabase-js';
import { publicWebsite, withBase } from '@/utils/basePath';
import { takeRecoveryLink } from '@/utils/recoveryEntry';

// Never reuse a saved login, broadcast a login, or persist recovery credentials.
const client = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { storageKey: 'pbac-recovery', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

async function validate() {
  const link = takeRecoveryLink();
  if (!link) return false;
  const { data, error } = await client.auth.setSession(link);
  if (error || !data.user) return false;
  const { data: role } = await client.from('user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
  if (role?.role === 'teacher' || role?.role === 'admin') return true;
  await client.auth.signOut({ scope: 'local' });
  return false;
}

// Share one validation across React StrictMode mounts.
const validation = validate().catch(() => false);
const input = 'block w-full mt-2 rounded-xl border border-border bg-background text-foreground px-4 py-3 focus-visible:ring-2 focus-visible:ring-amber-500';
const action = 'block w-full rounded-xl bg-[#8b0000] text-white py-3 font-semibold hover:bg-[#6b0000] disabled:opacity-60';

export default function StaffRecovery({ reset }: { reset: boolean }) {
  const [phase, setPhase] = useState<'email' | 'sent' | 'checking' | 'invalid' | 'password' | 'done'>(reset ? 'checking' : 'email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (reset) void validation.then(ok => setPhase(ok ? 'password' : 'invalid'));
  }, [reset]);
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || seconds) return;
    const fields = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      if (phase === 'email') {
        const email = String(fields.get('email')).trim();
        const { error: failure } = await client.auth.resetPasswordForEmail(email, { redirectTo: publicWebsite() });
        if (failure?.status === 429) {
          // Supabase can return the same code for different limits. Only count down
          // when it explicitly reports the per-address cooldown.
          const wait = failure.message.match(/after (\d+) seconds?\b/i);
          if (wait && Number(wait[1]) > 0 && Number(wait[1]) <= 60) {
            setSeconds(Number(wait[1]));
            setError('มีการขอลิงก์สำหรับอีเมลนี้แล้ว กรุณาตรวจกล่องจดหมายและจดหมายขยะก่อนขอใหม่');
          } else if (/^email rate limit exceeded[.!]?$/i.test(failure.message.trim())) {
            setError('ระบบส่งอีเมลครบโควตารายชั่วโมงแล้ว กรุณาลองใหม่ภายหลัง หากเร่งด่วนให้ติดต่อผู้ดูแลวิทยาลัย');
          } else {
            setError('มีคำขอมากเกินไป กรุณาเว้นระยะแล้วลองใหม่ หากยังไม่ได้รับอีเมลให้ติดต่อผู้ดูแลวิทยาลัย');
          }
          return;
        }
        if (failure && (!failure.status || failure.status >= 500)) throw failure;
        // Do not disclose whether the email belongs to an account.
        setSeconds(60);
        setPhase('sent');
      } else if (phase === 'password') {
        const password = String(fields.get('password'));
        if (password.trim().length < 8) return setError('กรุณาใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร');
        if (password !== fields.get('confirm')) return setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
        const { error: failure } = await client.auth.updateUser({ password });
        if (failure) {
          if ([401, 403].includes(failure.status ?? 0) || failure.name === 'AuthSessionMissingError') {
            return setPhase('invalid');
          }
          if (failure.status === 422) return setError('กรุณาใช้รหัสผ่านที่รัดกุมและต่างจากรหัสเดิม');
          throw failure;
        }
        setPhase('done');
        await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
      }
    } catch {
      setError('ดำเนินการไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง');
    } finally {
      setBusy(false);
    }
  }

  const heading = {
    email: 'ลืมรหัสผ่าน', sent: 'ตรวจสอบอีเมล', checking: 'กำลังตรวจสอบลิงก์…',
    invalid: 'ไม่สามารถใช้ลิงก์นี้ได้', password: 'ตั้งรหัสผ่านใหม่', done: 'เปลี่ยนรหัสผ่านสำเร็จ',
  };
  return (
    <main className="min-h-screen grid place-items-center bg-gradient-to-br from-muted to-background p-4 text-foreground">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-9 shadow-xl text-center">
        <img className="mx-auto h-16 w-16 object-contain" src={withBase('/logo.png')} alt="P-BAC" />
        <p className="my-3 text-sm font-semibold text-red-800 dark:text-amber-300">P-BAC · ครูและบุคลากร</p>
        <h1 role="status" className="text-2xl font-bold mb-5">{heading[phase]}</h1>
        {(phase === 'email' || phase === 'password') && (
          <form onSubmit={submit} className="text-left space-y-5">
            {phase === 'email' ? (
              <label className="block">อีเมลที่ลงทะเบียนกับวิทยาลัย
                <input className={input} type="email" name="email" autoComplete="email" required />
              </label>
            ) : <>
              <label className="block">รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
                <input className={input} type="password" name="password" autoComplete="new-password" required />
              </label>
              <label className="block">ยืนยันรหัสผ่านใหม่
                <input className={input} type="password" name="confirm" autoComplete="new-password" required />
              </label>
            </>}
            {error && <p role="alert" className="text-red-800 dark:text-red-300">{error}</p>}
            <button className={action} disabled={busy || seconds > 0}>
              {busy ? 'กำลังดำเนินการ…' : seconds ? 'ลองใหม่ใน ' + seconds + ' วินาที' : reset ? 'บันทึกรหัสผ่านใหม่' : 'ส่งลิงก์ตั้งรหัสผ่าน'}
            </button>
          </form>
        )}
        {phase === 'sent' && <>
          <p>หากอีเมลนี้ลงทะเบียนไว้และรับอีเมลได้ คุณจะได้รับลิงก์ตั้งรหัสผ่าน กรุณาตรวจสอบจดหมายขยะด้วย</p>
          <button className="mt-4 underline disabled:opacity-70" disabled={seconds > 0} onClick={() => setPhase('email')}>
            {seconds ? 'ขอใหม่ได้ใน ' + seconds + ' วินาที' : 'ขอลิงก์ใหม่'}
          </button>
        </>}
        {phase === 'invalid' && <>
          <p className="mb-4">ลิงก์อาจหมดอายุ ถูกใช้แล้ว หรือบัญชีนี้ไม่ใช่บัญชีบุคลากร</p>
          <a className={action} href={withBase('/login/forgot-password/')}>ขอลิงก์ใหม่</a>
        </>}
        {phase === 'done' && <p>กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่</p>}
        <a className="mt-5 inline-block py-2 font-semibold underline" href={withBase('/login/')}>กลับหน้าเข้าสู่ระบบ</a>
      </section>
    </main>
  );
}
