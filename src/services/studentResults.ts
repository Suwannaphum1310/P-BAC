import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { studentAuthService } from './studentAuthService';

type Tables = Database['public']['Tables'];
type Results = {
  grades: (Tables['grades']['Row'] & {subjects: {id: string; code: string; name: string} | null})[];
  attendance: (Tables['attendance']['Row'] & { subject_name?: string | null })[];
};

export async function studentResults(studentId: string): Promise<Results> {
  const session = studentAuthService.getSavedSession();
  if (!session?.token || session.student?.id !== studentId) throw new Error('Student session required');
  const { data, error } = await supabase.rpc('student_results', { _token: session.token });
  if (!error && data) return data as unknown as Results;
  // Compatibility only while the new function is absent, never on authorization errors.
  if (error?.code !== 'PGRST202') throw new Error('Student results unavailable');
  const [grades, attendance] = await Promise.all([
    supabase.from('grades').select('*, subjects(id, name, code)').eq('student_id', studentId)
      .order('academic_year', { ascending: false }).order('semester', { ascending: false }),
    supabase.from('attendance').select('*').eq('student_id', studentId).order('check_in_time', { ascending: false }),
  ]);
  if (grades.error || attendance.error) throw new Error('Student results unavailable');
  return { grades: grades.data, attendance: attendance.data };
}

// Never include the session token in a query key or persisted state.
export function resultOptions(studentId: string) {
  const session = studentAuthService.getSavedSession();
  const valid = Boolean(session?.token && session.student?.id === studentId);
  return queryOptions({
    queryKey: ['student-results', studentId, valid ? session?.startedAt ?? session?.timestamp ?? 'legacy' : 'signed-out'],
    queryFn: () => studentResults(studentId),
    enabled: valid,
    staleTime: 30_000,
    gcTime: 60_000,
    retry: false,
  });
}
