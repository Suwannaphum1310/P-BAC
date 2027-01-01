import { studentAuthService } from '@/services/studentAuthService';
import { StaffBoundary } from './StaffBoundary';
import { Navigate, Link } from 'react-router-dom';
import { useAuth, AppRole } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: AppRole | AppRole[];
}

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, profile, role, loading, roleLoading, profileLoading } = useAuth();

  // ONLY show full-screen loader on INITIAL load when user or role is not yet resolved.
  // Once user and role are established, background re-validations (e.g. tab switches) must NEVER unmount children!
  if (loading || (!role && roleLoading) || (user && profileLoading && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  const loginPath = requiredRole === 'student' ? '/student-login' : '/login';
  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  if (role === 'student' && !requiredRole && studentAuthService.getSavedSession()?.supportUntil) {
    return <Navigate to="/student" replace />;
  }

  // Suspended accounts are rejected by AuthContext; never allow protected pages to render.
  if (profile?.status === 'inactive') {
    return <Navigate to={loginPath} replace />;
  }

  // Temporary passwords must be changed before using any other portal page.
  if (profile?.must_change_password) {
    return <Navigate to="/force-change-password" replace />;
  }

  const isRoleAllowed = (targetRole: AppRole | null) => {
    if (!requiredRole) return true;
    // บทบาทต้องมาจาก AuthContext (Supabase session + ตาราง user_roles) เท่านั้น
    if (!targetRole) return false;
    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(targetRole);
    }
    return targetRole === requiredRole;
  };

  // Check if user has the required role (only evaluate if role is resolved)
  if (requiredRole && !isRoleAllowed(role)) {
    const roleLabels: Record<string, string> = {
      admin: 'Super Admin',
      teacher: 'อาจารย์',
      student: 'นักศึกษา',
    };

    const roleDashboards: Record<string, string> = {
      admin: '/dashboard',
      teacher: '/dashboard',
      student: '/student',
    };

    const currentRoleLabel = role ? roleLabels[role] || role : 'ไม่ทราบ';
    const correctDashboard = role ? roleDashboards[role] : '/';
    const requiredLabel = Array.isArray(requiredRole)
      ? requiredRole.map(r => roleLabels[r] || r).join(' หรือ ')
      : roleLabels[requiredRole] || requiredRole;

    return (
      <div className="min-h-screen flex items-center justify-center bg-muted">
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="fa-solid fa-user-shield text-2xl text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">ไม่สามารถเข้าถึงหน้านี้ได้</h1>
          <p className="text-muted-foreground mb-4">
            คุณกำลังล็อกอินด้วยบัญชี <span className="font-semibold text-primary">{currentRoleLabel}</span>
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            หน้านี้สำหรับ <span className="font-medium">{requiredLabel}</span> เท่านั้น
          </p>
          <div className="flex flex-col gap-3">
            <Link
              to={correctDashboard}
              className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-full font-medium hover:bg-primary/90 transition-colors"
            >
              <i className="fa-solid fa-home" />
              ไปหน้าหลักของคุณ
            </Link>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <i className="fa-solid fa-arrow-left" />
              กลับหน้าแรก
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (role === 'admin' || role === 'teacher') {
    return <StaffBoundary userId={user.id} role={role}>{children}</StaffBoundary>;
  }
  return <>{children}</>;
};

export default ProtectedRoute;

