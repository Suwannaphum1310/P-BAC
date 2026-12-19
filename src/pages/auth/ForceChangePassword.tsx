import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const ForceChangePassword = () => {
  const { user, profile, role, loading, profileLoading, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const mustChangePassword = profile?.must_change_password === true;

  useEffect(() => {
    if (loading || profileLoading || !user || !profile) return;
    if (profile.must_change_password) return;
    navigate(role === 'student' ? '/student' : '/dashboard', { replace: true });
  }, [loading, profileLoading, user, profile, role, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-border">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (profile?.status === 'inactive') {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (newPassword.trim().length < 6) {
      setErrorMessage('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    if (!user) return;

    setSubmitting(true);
    try {
      const { error: passwordError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (passwordError) {
        const msg = passwordError.message || '';
        if (msg.toLowerCase().includes('should be different') || msg.toLowerCase().includes('same password')) {
          toast.error('กรุณาตั้งรหัสผ่านใหม่ที่ไม่ซ้ำกับรหัสผ่านชั่วคราวเดิม');
        } else if (msg.toLowerCase().includes('password')) {
          toast.error('รหัสผ่านใหม่ไม่ผ่านเงื่อนไขของระบบ', { description: msg });
        } else {
          toast.error('ไม่สามารถเปลี่ยนรหัสผ่านได้', { description: msg });
        }
        return;
      }

      const { error: flagError } = await supabase
        .from('profiles')
        .update({ must_change_password: false })
        .eq('user_id', user.id);

      if (flagError) {
        toast.error('เปลี่ยนรหัสผ่านแล้ว แต่ไม่สามารถบันทึกสถานะการเปลี่ยนรหัสผ่านได้', {
          description: flagError.message,
        });
        await refreshProfile();
        return;
      }

      await refreshProfile();
      toast.success('เปลี่ยนรหัสผ่านสำเร็จ', {
        description: 'บัญชีของคุณพร้อมใช้งานแล้ว',
      });
      navigate(role === 'student' ? '/student' : '/dashboard', { replace: true });
    } catch (err: any) {
      toast.error('เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน', {
        description: err?.message || 'กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted to-border py-16 px-4">
      <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-2xl relative z-10 p-7 sm:p-10 rounded-2xl w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#8b0000]/10 text-[#8b0000] dark:text-red-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-1.5">ตั้งรหัสผ่านใหม่</h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            บัญชีนี้ใช้รหัสผ่านชั่วคราวจากผู้ดูแลระบบ
            <br />
            กรุณากำหนดรหัสผ่านส่วนตัวใหม่ก่อนเข้าใช้งานพอร์ทัล
          </p>
        </div>

        {profile?.full_name || user.email ? (
          <div className="mb-5 rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs">
            {profile?.full_name && (
              <div className="font-semibold text-foreground truncate">{profile.full_name}</div>
            )}
            {user.email && (
              <div className="font-mono text-muted-foreground truncate">{user.email}</div>
            )}
          </div>
        ) : null}

        {profile && !mustChangePassword ? (
          <div className="mb-5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>บัญชีนี้ตั้งรหัสผ่านส่วนตัวเรียบร้อยแล้ว กำลังพาไปยังหน้าหลัก...</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-foreground">
              รหัสผ่านใหม่
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                autoFocus
                required
                disabled={submitting}
                className="w-full pl-4 pr-11 py-3 rounded-xl border border-border bg-background focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#8b0000]/20 transition-all text-foreground text-sm disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
                aria-label={showNew ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-semibold mb-1.5 text-foreground">
              ยืนยันรหัสผ่านใหม่
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                required
                disabled={submitting}
                className="w-full pl-4 pr-11 py-3 rounded-xl border border-border bg-background focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#8b0000]/20 transition-all text-foreground text-sm disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-md transition-colors"
                aria-label={showConfirm ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || loggingOut}
            className="w-full bg-[#8b0000] hover:bg-[#6b0000] text-white py-3.5 rounded-xl font-bold shadow-lg shadow-[#8b0000]/25 hover:shadow-xl transition-all duration-300 disabled:opacity-50 text-sm flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                กำลังบันทึกรหัสผ่านใหม่...
              </>
            ) : (
              'บันทึกรหัสผ่านใหม่'
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-border flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            ต้องเปลี่ยนรหัสผ่านก่อนใช้งานครั้งแรก
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={submitting || loggingOut}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {loggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
            ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  );
};

export default ForceChangePassword;
