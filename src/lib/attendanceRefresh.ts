import { supabase } from '@/integrations/supabase/client';

export interface AttendanceRecord {
  revision: string;
  id: string;
  student_id: string;
  status: string;
  check_in_time: string;
  note: string | null;
}

// The monthly sheet and the daily absence totals both need the complete month.
export async function readAttendance(
  schedule: string, date: string, previous: string, canApply: () => boolean,
) {
  const month = date.slice(0, 7);
  const next = new Date(month + '-01T00:00:00Z');
  next.setUTCMonth(next.getUTCMonth() + 1);
  const start = month + '-01T00:00:00+07:00';
  const end = next.toISOString().slice(0, 10) + 'T00:00:00+07:00';
  const query = <T extends string>(columns: T, count = false) =>
    supabase.from('attendance').select(columns, count ? { count: 'exact' } : {})
      .eq('schedule_entry_id', schedule)
      .gte('check_in_time', start).lt('check_in_time', end)
      .order('updated_at', { ascending: false, nullsFirst: false }).order('id');
  // Each insert/update generates a new revision. Count also catches removal
  // of an older row, even when the newest row has not changed.
  if (previous) {
    const { data, count, error } = await query('revision', true).limit(1);
    if (!canApply()) return;
    if (error || count == null) throw error ?? new Error('Missing attendance count');
    if (previous === count + ':' + (data[0]?.revision ?? '')) return null;
  }
  const records: AttendanceRecord[] = [];
  for (;;) {
    const { data, error } = await query('id,revision,student_id,status,check_in_time,note')
      .range(records.length, records.length + 499);
    if (!canApply()) return;
    if (error) throw error;
    records.push(...data);
    if (data.length < 500) break;
  }
  if (new Set(records.map(row => row.id)).size !== records.length) {
    throw new Error('Attendance changed during pagination');
  }
  return { records, version: records.length + ':' + (records[0]?.revision ?? '') };
}

// Only check an open, visible class. Coalesce focus, pageshow and reconnect events.
export function watchAttendance(check: () => Promise<void>, busy: () => boolean) {
  let stopped = false;
  let checking = false;
  let lastCheck = Date.now();
  let timer: number;

  function schedule(delay: number) {
    window.clearTimeout(timer);
    if (!stopped && !document.hidden && navigator.onLine) {
      timer = window.setTimeout(run, delay);
    }
  }

  async function run() {
    if (stopped || checking || document.hidden || !navigator.onLine) return;
    if (busy()) return schedule(3000);
    checking = true;
    lastCheck = Date.now();
    try {
      await check();
    } finally {
      checking = false;
      schedule(60_000);
    }
  }

  function resume() {
    if (!checking) schedule(Math.max(0, 15_000 - (Date.now() - lastCheck)));
  }
  const events = ['focus', 'pageshow', 'online', 'offline'];
  events.forEach(event => window.addEventListener(event, resume));
  document.addEventListener('visibilitychange', resume);
  schedule(60_000);
  return () => {
    stopped = true;
    window.clearTimeout(timer);
    events.forEach(event => window.removeEventListener(event, resume));
    document.removeEventListener('visibilitychange', resume);
  };
}
