import { createContext, useContext, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { canVisit, resolveAccess, type StaffAccess } from '@/utils/staffAccess';

const Context = createContext<(StaffAccess & { legacy?: boolean }) | null>(null);
export const useStaff = () => {
  const access = useContext(Context);
  if (!access) throw new Error('StaffBoundary required');
  return access;
};

export function StaffBoundary({ userId, role, children }: {
  userId: string; role: 'teacher' | 'admin'; children: ReactNode;
}) {
  const { pathname } = useLocation();
  const query = useQuery({
    queryKey: ['staff-access', userId, role],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('staff_portal_access');
      // Only an independently verified legacy owner can use the pre-migration console.
      if (role === 'admin' && error?.code === 'PGRST202') {
        const [account, profile] = await Promise.all([
          supabase.from('user_roles').select('user_id, role').eq('user_id', userId).maybeSingle(),
          supabase.from('profiles').select('user_id, status, must_change_password').eq('user_id', userId).maybeSingle(),
        ]);
        if (account.error || profile.error || account.data?.user_id !== userId ||
            account.data.role !== 'admin' || profile.data?.user_id !== userId ||
            profile.data.status !== 'active' || profile.data.must_change_password !== false) {
          throw new Error('Legacy administrator verification failed');
        }
        return { ...resolveAccess('admin')!, legacy: true };
      }
      if (error) throw error;
      if (!data || data.user_id !== userId || data.role !== role || !Array.isArray(data.duties) ||
          (role === 'admin' ? data.level !== 'super_admin' : !['teacher', 'admin'].includes(data.level))) {
        throw new Error('Account changed');
      }
      return { ...resolveAccess(role, data)!, legacy: false };
    },
    retry: false, staleTime: 0, gcTime: 0, refetchInterval: 60000, refetchOnWindowFocus: 'always',
  });
  if (query.isPending) return <p role="status" className="p-10 text-center">กำลังตรวจสอบสิทธิ์บุคลากร…</p>;
  if (query.isError) return <div role="alert" className="p-10 text-center">
    <p>{'code' in query.error && query.error.code === 'PGRST202'
      ? 'ระบบสิทธิ์บุคลากรยังไม่พร้อม กรุณาแจ้งผู้ดูแลให้ตรวจสอบการติดตั้ง Staff Portal'
      : 'ตรวจสอบสิทธิ์ไม่ได้ กรุณาลองอีกครั้งหรือติดต่อผู้ดูแลระบบ'}</p>
    <button className="mt-4 underline" onClick={() => location.reload()}>โหลดใหม่</button>
    <Link className="ml-5 underline" to="/">กลับหน้าแรก</Link>
  </div>;
  const access = query.data;
  const sharedPage = ['/profile', '/redirect'].includes(pathname.toLowerCase().replace(/\/+$/, ''));
  if (!sharedPage && !canVisit(access, pathname)) {
    return <div role="alert" className="p-10 text-center">
      <h1 className="font-bold">บัญชีนี้ไม่ได้รับสิทธิ์ในหน้านี้</h1>
      <Link to="/dashboard" className="mt-4 inline-block text-primary underline">กลับ P-BAC Staff Portal</Link>
    </div>;
  }
  return <Context.Provider key={[userId, access.level, access.legacy, ...access.duties].join(':')} value={access}>{children}</Context.Provider>;
}
