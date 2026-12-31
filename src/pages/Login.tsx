import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';
import {
  useAuth,
  resolveTeacherName,
  getCachedTeacherProfile,
  fetchTeacherDirectoryByEmail,
} from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { publicWebsite, withBase } from '@/utils/basePath';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().min(1, 'กรุณากรอกอีเมลหรือชื่อผู้ใช้'),
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน'),
});

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectedFromStudent = searchParams.get('from') === 'student';
  const { signIn, signOut, user, loading, role, profile, profileLoading } = useAuth();

  // Prefill email if redirected from another portal
  useEffect(() => {
    const prefillEmail = searchParams.get('email');
    if (prefillEmail) {
      setEmail(prefillEmail);
    }
  }, [searchParams]);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      if (profile?.status === 'inactive') return;
      if (profileLoading && !profile) return;
      if (profile?.must_change_password) {
        navigate('/force-change-password', { replace: true });
        return;
      }
      if (role === 'teacher' || role === 'admin') {
        navigate('/dashboard', { replace: true });
      } else if (role === 'student') {
        toast.info('คุณได้เข้าสู่ระบบในฐานะนักศึกษาอยู่แล้ว กำลังนำคุณไปยังหน้านักศึกษา');
        navigate('/student', { replace: true });
      }
    }
  }, [user, loading, role, profile, profileLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);

    try {
      // Validate inputs
      const result = loginSchema.safeParse({ email, password });
      if (!result.success) {
        const fieldErrors: { email?: string; password?: string } = {};
        result.error.errors.forEach((err) => {
          if (err.path[0] === 'email') fieldErrors.email = err.message;
          if (err.path[0] === 'password') fieldErrors.password = err.message;
        });
        setErrors(fieldErrors);
        setIsLoading(false);
        return;
      }

      const cleanInput = email.trim();

      // ─────────────────────────────────────────────────────────────
      // [SECURITY GUARD 1]: ตรวจสอบว่าผู้ใช้กรอกบัญชีนักศึกษาหรือไม่
      // ใช้ RPC ฝั่งเซิร์ฟเวอร์ เพื่อไม่ให้ anon อ่านตาราง students/applications
      // ─────────────────────────────────────────────────────────────
      const { data: identifierRole } = await supabase.rpc('public_identifier_role', {
        _identifier: cleanInput,
      });

      if (identifierRole === 'student') {
        await signOut();
        setIsLoading(false);
        toast.error('บัญชีนี้เป็นบัญชีนักศึกษา ไม่สามารถเข้าสู่ระบบผ่านหน้าสำหรับอาจารย์ได้', {
          duration: 5000,
          description: 'ระบบกำลังนำคุณไปยังหน้าเข้าสู่ระบบสำหรับนักศึกษา...',
        });
        setTimeout(() => {
          navigate(`/student-login?studentId=${encodeURIComponent(cleanInput)}&from=teacher`);
        }, 1500);
        return;
      }

      // Prepare auth email for Supabase
      const authEmail = cleanInput.includes('@') ? cleanInput : `${cleanInput}@pbac.ac.th`;
      const res = await signIn(authEmail, password);

      if (res.error) {
        const message = res.error.message || '';
        if (message.includes('บัญชีนี้ถูกระงับการใช้งาน')) {
          toast.error('บัญชีนี้ถูกระงับการใช้งาน', {
            duration: 5000,
            description: 'กรุณาติดต่อผู้ดูแลระบบเพื่อขอเปิดใช้งานบัญชีอีกครั้ง',
          });
        } else if (message.includes('Invalid login credentials')) {
          toast.error('อีเมล/ชื่อผู้ใช้ หรือรหัสผ่านไม่ถูกต้อง');
        } else if (message.includes('Email not confirmed')) {
          toast.error('กรุณายืนยันอีเมลของคุณก่อนเข้าสู่ระบบ หรือให้ผู้ดูแลระบบสร้างบัญชีในระบบ');
        } else {
          toast.error('เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
        }
        setIsLoading(false);
        return;
      }

      // Success path with Supabase Auth:
      const { data: { user: currentUser } } = await supabase.auth.getUser();

      // บทบาทต้องมาจากตาราง user_roles เท่านั้น ห้ามเดาจากชื่ออีเมล
      const currentRole = res.role;

      if (currentRole === 'student') {
        await signOut();
        setIsLoading(false);
        toast.error('บัญชีนี้เป็นบัญชีนักศึกษา ไม่สามารถเข้าสู่ระบบผ่านหน้าสำหรับอาจารย์ได้', {
          duration: 5000,
          description: 'ระบบกำลังนำคุณไปยังหน้าเข้าสู่ระบบสำหรับนักศึกษา...',
        });
        setTimeout(() => {
          navigate(`/student-login?studentId=${encodeURIComponent(cleanInput)}&from=teacher`);
        }, 1500);
        return;
      }

      if (currentRole !== 'teacher' && currentRole !== 'admin') {
        await signOut();
        setIsLoading(false);
        toast.error('บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าใช้งานระบบอาจารย์และบุคลากร', {
          description: 'กรุณาติดต่อผู้ดูแลระบบเพื่อกำหนดบทบาทในตาราง user_roles',
        });
        return;
      }

      if (res.mustChangePassword) {
        toast.info('กรุณาตั้งรหัสผ่านใหม่ก่อนเข้าใช้งานระบบ', {
          description: 'บัญชีนี้ใช้รหัสผ่านชั่วคราวจากผู้ดูแลระบบ',
        });
        window.location.href = withBase('/force-change-password');
        return;
      }

      // Persist resolved profile for fast rendering (ไม่ใช่หลักฐานยืนยันสิทธิ์)
      let dbProfile: any = null;
      if (currentUser?.id) {
        const { data } = await supabase
          .from('profiles')
          .select('full_name, position, email, phone, avatar_url')
          .eq('user_id', currentUser.id)
          .maybeSingle();
        dbProfile = data;
      }

      const cachedProfile = getCachedTeacherProfile(authEmail);
      const teacherRow =
        !dbProfile?.full_name || !dbProfile?.avatar_url
          ? await fetchTeacherDirectoryByEmail(authEmail)
          : null;

      const sessionPayload = {
        id: currentUser?.id || `user_${Date.now()}`,
        email: dbProfile?.email || authEmail,
        full_name:
          dbProfile?.full_name ||
          cachedProfile?.full_name ||
          currentUser?.user_metadata?.full_name ||
          teacherRow?.name ||
          resolveTeacherName(authEmail, currentUser?.user_metadata?.full_name),
        position: dbProfile
          ? dbProfile.position
          : cachedProfile?.position ||
            currentUser?.user_metadata?.position ||
            teacherRow?.position ||
            (currentRole === 'admin' ? 'ผู้ดูแลระบบ' : 'อาจารย์ผู้สอน'),
        phone:
          dbProfile?.phone ??
          cachedProfile?.phone ??
          currentUser?.user_metadata?.phone ??
          teacherRow?.phone ??
          null,
        avatar_url:
          dbProfile?.avatar_url ||
          cachedProfile?.avatar_url ||
          currentUser?.user_metadata?.avatar_url ||
          teacherRow?.avatar_url ||
          null,
        role: currentRole,
        status: dbProfile?.status === 'inactive' ? 'inactive' : 'active',
        must_change_password: Boolean(dbProfile?.must_change_password),
      };
      localStorage.setItem('pbac_teacher_session', JSON.stringify(sessionPayload));

      toast.success('เข้าสู่ P-BAC Staff Portal สำเร็จ');

      window.location.href = withBase('/dashboard');
    } catch (err: any) {
      console.error('[Login] Unexpected error during submit:', err);
      toast.error('เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง');
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-border">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-border py-20 px-4">
      <div className="bg-white/75 dark:bg-slate-900/50 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-2xl relative z-10 p-8 sm:p-12 rounded-2xl w-full max-w-md text-center">
        <div className="mb-6">
          <div className="w-18 h-18 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
            <i className="fa-solid fa-chalkboard-user text-4xl block" />
          </div>
          <h1 className="text-2xl font-bold mb-1.5 text-foreground">P-BAC Staff Portal</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">เข้าสู่ระบบเพื่อจัดการการเรียนการสอนและข้อมูลวิทยาลัย (รวมถึงผู้ดูแลระบบ)</p>
        </div>

        {/* Alert when redirected from student portal */}
        {redirectedFromStudent && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs text-left flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
            <i className="fa-solid fa-triangle-exclamation mt-0.5 text-amber-600 dark:text-amber-400 shrink-0 text-sm" />
            <div>
              <p className="font-semibold mb-0.5">นำทางมายังพอร์ทัลที่ถูกต้อง</p>
              <p className="leading-relaxed opacity-90">ระบบตรวจพบว่าคุณใช้บัญชีอาจารย์/ผู้ดูแลระบบ จึงได้นำคุณมายังหน้าเข้าสู่ระบบสำหรับอาจารย์และบุคลากร กรุณาเข้าสู่ระบบที่นี่ครับ</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div>
            <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-foreground">
              อีเมล หรือ ชื่อผู้ใช้
            </label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="กรอกอีเมล หรือ ชื่อผู้ใช้"
              required
              autoFocus
              className={`w-full px-4 py-3 rounded-xl focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#8b0000]/20 transition-all text-foreground text-sm ${
                errors.email ? 'border-destructive' : 'border-border'
              }`}
            />
            {errors.email && (
              <p className="text-destructive text-xs mt-1">{errors.email}</p>
            )}
          </div>
          <div>
            <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-foreground">
              รหัสผ่าน
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                required
                className={`w-full pl-4 pr-11 py-3 rounded-xl focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#8b0000]/20 transition-all text-foreground text-sm ${
                  errors.password ? 'border-destructive' : 'border-border'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-destructive text-xs mt-1">{errors.password}</p>
            )}
          </div>
          <div className="text-right">
            <a href={publicWebsite() + 'login/forgot-password/'} className="inline-flex min-h-11 items-center text-sm font-semibold text-red-800 dark:text-amber-300 hover:underline">
              ลืมรหัสผ่าน?
            </a>
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#8b0000] hover:bg-[#6b0000] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-[#8b0000]/25 hover:shadow-xl transition-all duration-300 disabled:opacity-50 text-sm"
          >
            {isLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบอาจารย์ & บุคลากร'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-border flex items-center justify-between text-xs">
          <Link to="/" className="text-muted-foreground hover:text-foreground flex items-center gap-1.5">
            <i className="fa-solid fa-arrow-left" />
            <span>กลับหน้าหลัก</span>
          </Link>
          <Link to="/student-login" className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline flex items-center gap-1.5">
            <i className="fa-solid fa-user-graduate" />
            <span>ไปหน้าสำหรับนักศึกษา</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;