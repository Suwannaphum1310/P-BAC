import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Global guard: while a staff/teacher account still uses an admin-issued
 * temporary password, every route except /force-change-password is blocked.
 */
const ForcePasswordChangeGate = ({ children }: { children: ReactNode }) => {
  const { user, profile } = useAuth();
  const location = useLocation();

  if (location.pathname === '/force-change-password') {
    return <>{children}</>;
  }

  if (
    user &&
    profile?.status !== 'inactive' &&
    profile?.must_change_password === true
  ) {
    return <Navigate to="/force-change-password" replace />;
  }

  return <>{children}</>;
};

export default ForcePasswordChangeGate;
