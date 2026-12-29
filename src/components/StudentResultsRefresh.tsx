import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { resultOptions } from '@/services/studentResults';

export function useStudentResults(id: string) {
  const client = useQueryClient();
  const query = useQuery({
    ...resultOptions(id),
    refetchInterval: 120_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    // Returning from another window may not trigger a visibility change.
    function onFocus() {
      const current = resultOptions(id);
      if (current.enabled && !document.hidden && navigator.onLine) {
        void client.fetchQuery(current).catch(() => undefined);
      }
    }
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [client, id]);

  return query;
}

export function StudentResultsRefresh({ query }: { query: ReturnType<typeof useStudentResults> }) {
  const time = query.dataUpdatedAt;
  return <div className="mb-4 flex flex-wrap items-center justify-end gap-2 text-sm">
    <span role="status" className="text-muted-foreground">
      {query.isError ? 'อัปเดตไม่สำเร็จ ' : query.isPaused ? 'รอการเชื่อมต่อ ' : ''}
      {time > 0 && <>ข้อมูลล่าสุด {new Date(time).toLocaleTimeString('th-TH')}</>}
    </span>
    <button type="button" disabled={query.isFetching || query.isPaused || !query.isEnabled}
      onClick={() => void query.refetch({ cancelRefetch: false })}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 font-medium text-foreground hover:bg-muted disabled:opacity-60">
      <RefreshCw size={16} className={query.isFetching ? 'animate-spin' : ''} /> รีเฟรช
    </button>
  </div>;
}
