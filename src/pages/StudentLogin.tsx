import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';
import { ArrowRight, HelpCircle, KeyRound, Eye, EyeOff, ShieldCheck, Loader2 } from 'lucide-react';
import { studentAuthService } from '@/services/studentAuthService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const loginSchema = z.object({
    studentId: z.string().min(1, 'กรุณากรอกรหัสนักศึกษา หรืออีเมล'),
    password: z.string().min(1, 'กรุณากรอกรหัสผ่าน'),
});

const StudentLogin = () => {
    const [studentId, setStudentId] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState<{ studentId?: string; password?: string }>({});
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const redirectedFromTeacher = searchParams.get('from') === 'teacher';
    const { signInStudent, signOut, user, loading, role } = useAuth();

    // Forgot password state
    const [forgotModalOpen, setForgotModalOpen] = useState(false);
    const [forgotForm, setForgotForm] = useState({
        studentId: '',
        verification: '', // Email or 13-digit National ID Card
        newPassword: '',
        confirmPassword: '',
    });
    const [isResetting, setIsResetting] = useState(false);
    const [forgotError, setForgotError] = useState('');
    const [showForgotPass, setShowForgotPass] = useState(false);
    const [showForgotConfirmPass, setShowForgotConfirmPass] = useState(false);

    const handleForgotSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotError('');

        if (!forgotForm.studentId.trim()) {
            setForgotError('กรุณากรอกรหัสนักศึกษา');
            return;
        }
        if (!forgotForm.verification.trim()) {
            setForgotError('กรุณากรอกอีเมลที่ลงทะเบียน หรือเลขบัตรประชาชน 13 หลัก');
            return;
        }
        if (!forgotForm.newPassword || forgotForm.newPassword.length < 4) {
            setForgotError('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร');
            return;
        }
        if (forgotForm.newPassword !== forgotForm.confirmPassword) {
            setForgotError('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
            return;
        }

        setIsResetting(true);
        try {
            const res = await studentAuthService.changePassword(
                forgotForm.studentId.trim(),
                forgotForm.verification.trim(),
                forgotForm.newPassword.trim()
            );

            if (!res.success) {
                setForgotError(res.error || 'ข้อมูลยืนยันตัวตนไม่ถูกต้อง');
                return;
            }

            toast.success('รีเซ็ตรหัสผ่านสำเร็จ กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่');
            setStudentId(forgotForm.studentId.trim());
            setPassword('');
            setForgotModalOpen(false);
            setForgotForm({ studentId: '', verification: '', newPassword: '', confirmPassword: '' });
        } catch (err: any) {
            setForgotError(err.message || 'เกิดข้อผิดพลาดในการรีเซ็ตรหัสผ่าน');
        } finally {
            setIsResetting(false);
        }
    };

    // Redirect if already logged in
    useEffect(() => {
        const prefillId = searchParams.get('studentId');
        const changed = searchParams.get('changed');
        if (prefillId) {
            setStudentId(prefillId);
        }
        if (changed === 'true') {
            toast.success('เปลี่ยนรหัสผ่านสำเร็จแล้ว กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่', { duration: 6000 });
        }

        if (!loading && user) {
            if (role === 'student' && !changed) {
                navigate('/student', { replace: true });
            } else if (role === 'teacher' || role === 'admin') {
                toast.info('คุณได้เข้าสู่ระบบในฐานะอาจารย์/ผู้ดูแลระบบอยู่แล้ว นำทางไปยังระบบจัดการ');
                navigate('/dashboard', { replace: true });
            }
        }
    }, [user, loading, role, navigate, searchParams]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        setIsLoading(true);

        const result = loginSchema.safeParse({ studentId, password });
        if (!result.success) {
            const fieldErrors: { studentId?: string; password?: string } = {};
            result.error.errors.forEach((err) => {
                if (err.path[0] === 'studentId') fieldErrors.studentId = err.message;
                if (err.path[0] === 'password') fieldErrors.password = err.message;
            });
            setErrors(fieldErrors);
            setIsLoading(false);
            return;
        }

        const cleanInput = studentId.trim();

        // ─────────────────────────────────────────────────────────────
        // [SECURITY GUARD 1]: ตรวจสอบว่าผู้ใช้กรอกบัญชีอาจารย์/แอดมินหรือไม่
        // ─────────────────────────────────────────────────────────────
        // ใช้ RPC ฝั่งเซิร์ฟเวอร์แทนการอ่านตาราง teachers โดยตรง
        const { data: identifierRole } = await supabase.rpc('public_identifier_role', {
            _identifier: cleanInput,
        });

        if (identifierRole === 'staff') {
            await signOut();
            studentAuthService.logout();
            setIsLoading(false);
            toast.error('บัญชีนี้เป็นบัญชีอาจารย์/ผู้ดูแลระบบ ไม่สามารถเข้าสู่ระบบผ่านหน้านักศึกษาได้', {
                duration: 5000,
                description: 'ระบบกำลังนำคุณไปยังหน้าเข้าสู่ระบบสำหรับอาจารย์และบุคลากร...',
            });
            setTimeout(() => {
                navigate(`/login?email=${encodeURIComponent(cleanInput)}&from=student`);
            }, 1500);
            return;
        }

        try {
            // First try Student ID authentication
            const { error: studentErr } = await signInStudent(cleanInput, password);

            if (!studentErr) {
                toast.success('เข้าสู่ระบบสำเร็จ ยินดีต้อนรับสู่ P-BAC Student Portal');
                navigate('/student');
                return;
            }

            // Fallback: If input is an email, check with Supabase Auth
            if (cleanInput.includes('@')) {
                const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
                    email: cleanInput,
                    password: password,
                });

                if (!authErr && authData?.user) {
                    // Check user role in user_roles
                    const { data: roleData } = await supabase
                        .from('user_roles')
                        .select('role')
                        .eq('user_id', authData.user.id)
                        .maybeSingle();

                    const userRole = roleData?.role;
                    if (userRole === 'teacher' || userRole === 'admin') {
                        await signOut();
                        studentAuthService.logout();
                        setIsLoading(false);
                        toast.error('บัญชีนี้เป็นบัญชีอาจารย์/ผู้ดูแลระบบ ไม่สามารถเข้าสู่ระบบผ่านหน้านักศึกษาได้', {
                            duration: 5000,
                            description: 'ระบบกำลังนำคุณไปยังหน้าเข้าสู่ระบบสำหรับอาจารย์และบุคลากร...',
                        });
                        setTimeout(() => {
                            navigate(`/login?email=${encodeURIComponent(cleanInput)}&from=student`);
                        }, 1500);
                        return;
                    }

                    if (userRole === 'student') {
                        toast.success('เข้าสู่ระบบสำเร็จ ยินดีต้อนรับสู่ P-BAC Student Portal');
                        navigate('/student');
                        return;
                    }
                }
            }

            toast.error(studentErr?.message || 'รหัสนักศึกษาหรือรหัสผ่านไม่ถูกต้อง');
        } catch (error: any) {
            console.error('Login error:', error);
            toast.error('เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง');
        } finally {
            setIsLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100 dark:from-slate-900 dark:to-slate-950">
                <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100 dark:from-slate-900 dark:to-slate-950 py-20 px-4">
            <div className="bg-white/75 dark:bg-slate-900/50 backdrop-blur-2xl border border-slate-200/80 dark:border-white/15 shadow-2xl relative z-10 p-8 sm:p-12 rounded-2xl w-full max-w-md text-center transition-colors">
                <div className="mb-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/20 text-white">
                        <i className="fa-solid fa-user-graduate text-3xl" />
                    </div>
                    <h1 className="text-2xl font-bold mb-1 text-slate-900 dark:text-white">เข้าสู่ระบบนักศึกษา</h1>
                    <p className="text-xs sm:text-sm text-muted-foreground">วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)</p>
                </div>

                {/* Alert when redirected from teacher portal */}
                {redirectedFromTeacher && (
                    <div className="mb-5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs text-left flex items-start gap-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
                        <i className="fa-solid fa-triangle-exclamation mt-0.5 text-amber-600 dark:text-amber-400 shrink-0 text-sm" />
                        <div>
                            <p className="font-semibold mb-0.5">นำทางมายังพอร์ทัลที่ถูกต้อง</p>
                            <p className="leading-relaxed opacity-90">ระบบตรวจพบว่าคุณใช้บัญชีนักศึกษา จึงได้นำคุณมายังหน้าเข้าสู่ระบบสำหรับนักศึกษา กรุณาเข้าสู่ระบบที่นี่ครับ</p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 text-left">
                    <div>
                        <label className="block text-xs sm:text-sm font-semibold text-slate-750 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                            <span>รหัสนักศึกษา</span>
                            <span className="text-[11px] font-normal text-muted-foreground">(หรืออีเมล)</span>
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                value={studentId}
                                onChange={(e) => setStudentId(e.target.value)}
                                placeholder="กรอกรหัสนักศึกษา หรือ อีเมล"
                                required
                                autoFocus
                                className={`w-full px-4 py-3 rounded-xl focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#8b0000]/20 transition-all bg-background text-foreground placeholder:text-muted-foreground text-sm font-mono ${
                                    errors.studentId ? 'border-red-500' : 'border-gray-300 dark:border-slate-700'
                                }`}
                            />
                        </div>
                        {errors.studentId && (
                            <p className="text-destructive text-xs mt-1">{errors.studentId}</p>
                        )}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs sm:text-sm font-semibold text-slate-750 dark:text-slate-300">
                                รหัสผ่าน
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    setForgotError('');
                                    setShowForgotPass(false);
                                    setShowForgotConfirmPass(false);
                                    setForgotForm(prev => ({
                                        ...prev,
                                        studentId: studentId.trim() || prev.studentId,
                                    }));
                                    setForgotModalOpen(true);
                                }}
                                className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 hover:underline font-medium"
                            >
                                ลืมรหัสผ่าน?
                            </button>
                        </div>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="กรอกรหัสผ่าน"
                                required
                                className={`w-full pl-4 pr-11 py-3 rounded-xl focus:outline-none focus:border-[#8b0000] focus:ring-2 focus:ring-[#8b0000]/20 transition-all bg-background text-foreground placeholder:text-muted-foreground text-sm ${
                                    errors.password ? 'border-red-500' : 'border-gray-300 dark:border-slate-700'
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
                        <p className="text-[11px] text-muted-foreground mt-1 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                                <HelpCircle size={12} className="flex-shrink-0" />
                                <span>ใช้รหัสผ่านที่วิทยาลัยออกให้ หรือรหัสผ่านที่คุณตั้งไว้</span>
                            </span>
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-500/25 hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 mt-2 text-sm"
                    >
                        {isLoading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>กำลังเข้าสู่ระบบ...</span>
                            </>
                        ) : (
                            <>
                                <span>เข้าสู่ระบบ Student Portal</span>
                                <ArrowRight size={16} />
                            </>
                        )}
                    </button>
                </form>

                {/* Helpful note for forgotten password */}
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-700/60 text-xs text-muted-foreground space-y-2.5">
                    <div className="p-2.5 bg-primary/5 rounded-lg border border-primary/20 text-center">
                        <Link to="/check-status" className="text-primary hover:underline font-bold inline-flex items-center gap-1.5">
                            <i className="fa-solid fa-magnifying-glass text-xs" />
                            สมัครเรียนใหม่? ตรวจสอบสถานะและรับรหัสผ่านที่นี่
                        </Link>
                    </div>
                    <p>
                        พบปัญหาเข้าสู่ระบบ หรือลืมรหัสผ่าน?{' '}
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            ติดต่ออาจารย์ประจำสาขาหรือฝ่ายทะเบียนเพื่อขอรีเซ็ตรหัสผ่าน
                        </span>
                    </p>
                    <div className="flex items-center justify-between pt-2">
                        <Link to="/" className="text-slate-500 hover:text-primary transition-colors inline-flex items-center gap-1 font-medium">
                            <i className="fa-solid fa-arrow-left text-[10px]" /> กลับหน้าแรก
                        </Link>
                        <Link to="/login" className="text-primary font-medium hover:underline inline-flex items-center gap-1">
                            <i className="fa-solid fa-chalkboard-user text-[10px]" /> หน้าสำหรับอาจารย์/บุคลากร
                        </Link>
                    </div>
                </div>
            </div>

            {/* Forgot Password Modal (Verify with Email or Citizen ID) */}
            <Dialog open={forgotModalOpen} onOpenChange={setForgotModalOpen}>
                <DialogContent className="sm:max-w-md dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-prompt">
                            <KeyRound className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            ตั้งรหัสผ่านใหม่ด้วยตนเอง
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleForgotSubmit} className="space-y-4 py-2">
                        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3 text-xs text-emerald-800 dark:text-emerald-200 space-y-1">
                            <div className="font-semibold flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                ยืนยันตัวตนเพื่อตั้งรหัสผ่านใหม่
                            </div>
                            <div className="text-[11px] opacity-90">
                                กรณีจำรหัสผ่านเดิมไม่ได้ ท่านสามารถใช้ <strong>อีเมลที่ลงทะเบียน</strong> หรือ <strong>เลขบัตรประชาชน 13 หลัก</strong> เพื่อชดเชยการยืนยันตัวตนได้
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <Label htmlFor="forgot-student-id" className="text-xs font-semibold">
                                    รหัสนักศึกษา (Student ID) *
                                </Label>
                                <Input
                                    id="forgot-student-id"
                                    value={forgotForm.studentId}
                                    onChange={(e) => setForgotForm(p => ({ ...p, studentId: e.target.value }))}
                                    placeholder="กรอกรหัสนักศึกษาของคุณ"
                                    className="font-mono mt-1 text-sm tracking-wider"
                                    required
                                />
                            </div>

                            <div>
                                <Label htmlFor="forgot-verification" className="text-xs font-semibold">
                                    อีเมลที่ลงทะเบียน หรือ เลขบัตรประชาชน 13 หลัก *
                                </Label>
                                <Input
                                    id="forgot-verification"
                                    value={forgotForm.verification}
                                    onChange={(e) => setForgotForm(p => ({ ...p, verification: e.target.value }))}
                                    placeholder="กรอกอีเมลที่ลงทะเบียน หรือ เลขบัตรประชาชน 13 หลัก"
                                    className="mt-1 text-sm"
                                    required
                                />
                                <p className="text-[11px] text-muted-foreground mt-1">
                                    ใช้ตรวจสอบความถูกต้องกับข้อมูลในระบบ
                                </p>
                            </div>

                            <div>
                                <Label htmlFor="forgot-new-pass" className="text-xs font-semibold">
                                    รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร) *
                                </Label>
                                <div className="relative mt-1">
                                    <Input
                                        id="forgot-new-pass"
                                        type={showForgotPass ? 'text' : 'password'}
                                        value={forgotForm.newPassword}
                                        onChange={(e) => setForgotForm(p => ({ ...p, newPassword: e.target.value }))}
                                        placeholder="ระบุรหัสผ่านใหม่ที่ต้องการ"
                                        className="pr-10 text-sm font-mono"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowForgotPass(!showForgotPass)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        aria-label={showForgotPass ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                        title={showForgotPass ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                    >
                                        {showForgotPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="forgot-confirm-pass" className="text-xs font-semibold">
                                    ยืนยันรหัสผ่านใหม่อีกครั้ง *
                                </Label>
                                <div className="relative mt-1">
                                    <Input
                                        id="forgot-confirm-pass"
                                        type={showForgotConfirmPass ? 'text' : 'password'}
                                        value={forgotForm.confirmPassword}
                                        onChange={(e) => setForgotForm(p => ({ ...p, confirmPassword: e.target.value }))}
                                        placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง"
                                        className="pr-10 text-sm font-mono"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowForgotConfirmPass(!showForgotConfirmPass)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                        aria-label={showForgotConfirmPass ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                        title={showForgotConfirmPass ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                                    >
                                        {showForgotConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {forgotError && (
                            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 font-medium">
                                {forgotError}
                            </div>
                        )}

                        <div className="flex gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setForgotModalOpen(false)}
                                className="flex-1"
                            >
                                ยกเลิก
                            </Button>
                            <Button
                                type="submit"
                                disabled={isResetting}
                                className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-medium"
                            >
                                {isResetting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                ตั้งรหัสผ่านใหม่
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default StudentLogin;
