import { type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { normalizeScheduleEntry } from '@/services/scheduleService';
import { useAuth } from '@/contexts/AuthContext';
import { hasDuty } from '@/utils/staffAccess';
import { useStaff } from './StaffBoundary';
import AdminLayout from './AdminLayout';

export function StaffHome({ children }: { children: ReactNode }) {
  const access = useStaff();
  // Mount the aggregate dashboard and release tools only for website Super Admins.
  if (access.level === 'super_admin') return <>{children}</>;
  return <AdminLayout title="แดชบอร์ด" home>{null}</AdminLayout>;
}

export function StaffSchedule({ children }: { children: ReactNode }) {
  const access = useStaff();
  return hasDuty(access, 'academic') ? <>{children}</> : <PersonalSchedule />;
}

function PersonalSchedule() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['staff-schedule', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('staff_schedule');
      if (error) throw error;
      return data.map(normalizeScheduleEntry);
    },
    gcTime: 0,
  });
  return <AdminLayout title="ตารางสอนของฉัน">
    <section className="rounded-2xl bg-card border p-5">
      <h2 className="text-lg font-bold">คาบที่ได้รับมอบหมาย</h2>
      {query.isPending ? <p role="status">กำลังโหลด…</p> :
        query.isError ? <button className="underline" onClick={() => query.refetch()}>โหลดตารางสอนอีกครั้ง</button> :
        query.data.length ? <ul className="divide-y mt-3">
          {query.data.map(row => <li key={row.id} className="flex flex-wrap items-center gap-3 py-4">
            <span className="font-bold text-primary">{row.day_of_week} · คาบ {row.period_start}
              {row.period_span > 1 && '–' + (row.period_start + row.period_span - 1)}</span>
            <span className="flex-1 min-w-40">{row.subject_name || 'ยังไม่ระบุวิชา'}</span>
            <span className="text-sm text-muted-foreground">ปี {row.year} · {row.room_name || 'ยังไม่ระบุห้อง'}</span>
          </li>)}
        </ul> : <p className="mt-2 text-muted-foreground">ยังไม่มีคาบที่ผูกกับบัญชีนี้ กรุณาติดต่อฝ่ายวิชาการ</p>}
    </section>
  </AdminLayout>;
}
