import { supabase } from '@/integrations/supabase/client';

export interface TimeSlotConfig {
  period: number | 'lunch';
  time: string;
  label: string;
}

export interface ScheduleEntry {
  id: string;
  department_id: string;
  day_of_week: string;
  year?: number;
  period_start: number;
  period_span: number;
  subject_id?: string | null;
  subject_name: string | null;
  teacher_id?: string | null;
  teacher_name: string | null;
  room_id?: string | null;
  room_name: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
}

/**
 * Determine whether a department belongs to ปวส. (2 years) or ปวช. (3 years).
 */
export function isHvsDepartment(dept?: Pick<Department, 'code' | 'name'> | null): boolean {
  if (!dept) return false;
  return Boolean(dept.code?.includes('-HV') || dept.name?.includes('ปวส'));
}

/**
 * Return max study years: ปวช. = 3 years, ปวส. = 2 years.
 */
export function getMaxYearsForDepartment(dept?: Pick<Department, 'code' | 'name'> | null): number {
  return isHvsDepartment(dept) ? 2 : 3;
}

/**
 * Return valid year options array: [1, 2, 3] for ปวช. or [1, 2] for ปวส.
 */
export function getYearOptionsForDepartment(dept?: Pick<Department, 'code' | 'name'> | null): number[] {
  return isHvsDepartment(dept) ? [1, 2] : [1, 2, 3];
}

/**
 * Clamp a year number to the valid range for the given department.
 */
export function clampYearForDepartment(year: number | undefined | null, dept?: Pick<Department, 'code' | 'name'> | null): number {
  const maxYear = getMaxYearsForDepartment(dept);
  const parsed = Number(year) || 1;
  return Math.min(Math.max(1, parsed), maxYear);
}

/**
 * Encode year into day_of_week safely for Supabase backwards compatibility
 * (Year 1 keeps plain day name e.g. 'จันทร์', Year 2/3 becomes 'จันทร์::y2', 'จันทร์::y3').
 */
export function encodeScheduleDay(day: string, year?: number | null): string {
  const cleanDay = parseScheduleDay(day).day || 'จันทร์';
  const y = Number(year ?? parseScheduleDay(day).year) || 1;
  return y > 1 ? `${cleanDay}::y${y}` : cleanDay;
}

/**
 * Parse encoded day_of_week back into plain day name and year number (defaults to year 1).
 */
export function parseScheduleDay(rawDay?: string | null): { day: string; year: number } {
  if (!rawDay) return { day: 'จันทร์', year: 1 };
  const match = rawDay.match(/^(.*?)::y([1-3])$/);
  if (match) {
    return { day: match[1], year: Number(match[2]) || 1 };
  }
  return { day: rawDay, year: 1 };
}

/**
 * Normalize a schedule entry row from Supabase so day_of_week is plain Thai day and year is resolved.
 */
export function normalizeScheduleEntry<T extends Pick<ScheduleEntry, 'day_of_week'> & { year?: number }>(entry: T): T & { year: number } {
  const parsed = parseScheduleDay(entry.day_of_week);
  const resolvedYear = typeof entry.year === 'number' && entry.year >= 1 ? entry.year : parsed.year;
  return {
    ...entry,
    day_of_week: parsed.day,
    year: resolvedYear,
  };
}

// Check the schema before any write. Never downgrade after a permission error.
export async function supportsScheduleYear(): Promise<boolean> {
  const { error } = await supabase.from('schedule_entries').select('year').limit(0);
  if (!error) return true;
  if (error.code === '42703' && /\byear\b/i.test(error.message)) return false;
  throw error;
}

export async function restoreDepartmentSchedule(dept: string, entries: ScheduleEntry[]) {
  if (!entries.length) throw new Error('ไม่มีคาบเรียนให้กู้คืน');
  const rows = entries.map(item => {
    const e = normalizeScheduleEntry(item);
    return {
      day_of_week: e.day_of_week, year: e.year, period_start: e.period_start,
      period_span: e.period_span || 1, subject_id: e.subject_id || null,
      subject_name: e.subject_name || null, teacher_id: e.teacher_id || null,
      teacher_name: e.teacher_name || null, room_id: e.room_id || null, room_name: e.room_name || null,
    };
  });
  if (await supportsScheduleYear()) {
    const { data, error } = await supabase.rpc('staff_restore_schedule', { dept, entries: rows });
    if (error) throw error;
    return data.map(normalizeScheduleEntry);
  }
  // A pre-migration server has no transactional replacement RPC. Only insert into an empty timetable.
  const current = await supabase.from('schedule_entries').select('id').eq('department_id', dept).limit(1);
  if (current.error) throw current.error;
  if (current.data.length) throw new Error('กรุณาอัปเดตระบบตารางเรียนก่อนแทนที่คาบเดิม');
  const { data, error } = await supabase.from('schedule_entries').insert(
    rows.map(({year, day_of_week, ...rest}) => ({
      ...rest, department_id: dept, day_of_week: encodeScheduleDay(day_of_week, year),
    }))
  ).select();
  if (error) throw error;
  return data.map(normalizeScheduleEntry);
}

export interface Teacher {
  id: string;
  name: string;
  department_id?: string | null;
  email?: string | null;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
}

export interface RoomItem {
  id: string;
  name: string;
  building?: string | null;
}

export const DEFAULT_PVC_DEPARTMENTS: Department[] = [
  { id: '143dff07-a427-400f-b223-ecf6ffd2bd0d', name: 'ช่างยนต์', code: 'AUTO' },
  { id: '35d72ebc-12a2-4788-8765-5d394a937c85', name: 'อิเล็กทรอนิกส์', code: 'ELEC' },
  { id: 'f7ee4cdb-2162-435c-af2a-2336d36d6dd9', name: 'เทคโนโลยีธุรกิจดิจิทัล', code: 'DBT' },
  { id: 'f52ce2e4-0214-4e6a-8787-444a94a06fdc', name: 'การจัดการงานบริการสถานพยาบาล', code: 'HSM' },
  { id: '08112e4b-653e-43d0-bf16-d124cd2bb672', name: 'การบัญชี', code: 'ACCT' },
];

export const DEFAULT_HVS_DEPARTMENTS: Department[] = [
  { id: '143dff07-a427-400f-b223-ecf6ffd2bd0e', name: 'ช่างยนต์ (ปวส.)', code: 'AUTO-HV' },
  { id: '35d72ebc-12a2-4788-8765-5d394a937c86', name: 'อิเล็กทรอนิกส์ (ปวส.)', code: 'ELEC-HV' },
  { id: 'f7ee4cdb-2162-435c-af2a-2336d36d6dda', name: 'เทคโนโลยีธุรกิจดิจิทัล (ปวส.)', code: 'DBT-HV' },
  { id: 'f52ce2e4-0214-4e6a-8787-444a94a06fdd', name: 'การจัดการงานบริการสถานพยาบาล (ปวส.)', code: 'HSM-HV' },
  { id: '08112e4b-653e-43d0-bf16-d124cd2bb673', name: 'การบัญชี (ปวส.)', code: 'ACCT-HV' },
];

/**
 * Fetches all departments (both ปวช. and ปวส.) from Supabase.
 * If the 5 ปวส. departments are not yet in Supabase, attempts to insert them,
 * and guarantees that all 10 departments (5 ปวช. + 5 ปวส.) are returned.
 */
export async function fetchAndEnsureDepartments(): Promise<Department[]> {
  try {
    const { data } = await supabase
      .from('departments')
      .select('id, name, code')
      .order('name');

    let list: Department[] = data && data.length > 0 ? [...data] : [...DEFAULT_PVC_DEPARTMENTS];

    // Check which HVS departments are missing
    const missingHvs = DEFAULT_HVS_DEPARTMENTS.filter(
      hvs => !list.some(d => d.code === hvs.code)
    );

    if (missingHvs.length > 0) {
      // Try to persist missing HVS departments to Supabase
      try {
        const { data: inserted } = await supabase
          .from('departments')
          .insert(missingHvs)
          .select('id, name, code');

        if (inserted && inserted.length > 0) {
          for (const item of inserted) {
            if (!list.some(d => d.id === item.id || d.code === item.code)) {
              list.push(item);
            }
          }
        } else {
          for (const m of missingHvs) {
            list.push(m);
          }
        }
      } catch {
        for (const m of missingHvs) {
          list.push(m);
        }
      }
    }

    return list;
  } catch (err) {
    console.error('Error in fetchAndEnsureDepartments:', err);
    return [...DEFAULT_PVC_DEPARTMENTS, ...DEFAULT_HVS_DEPARTMENTS];
  }
}

export const DAYS_OF_WEEK = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'] as const;

export const DEFAULT_TIME_SLOTS: TimeSlotConfig[] = [
  { period: 1, time: '08:10 - 08:40', label: 'คาบ 1' },
  { period: 2, time: '08:40 - 09:30', label: 'คาบ 2' },
  { period: 3, time: '09:30 - 10:20', label: 'คาบ 3' },
  { period: 4, time: '10:20 - 11:10', label: 'คาบ 4' },
  { period: 5, time: '11:10 - 12:00', label: 'คาบ 5' },
  { period: 'lunch', time: '12:00 - 12:50', label: 'พักเที่ยง' },
  { period: 6, time: '12:50 - 13:40', label: 'คาบ 6' },
  { period: 7, time: '13:40 - 14:30', label: 'คาบ 7' },
  { period: 8, time: '14:30 - 15:20', label: 'คาบ 8' },
];

const STORAGE_KEY_TIMESLOTS = 'pbac_schedule_timeslots_v2';
const EVENT_TIMESLOTS_CHANGED = 'pbac_schedule_timeslots_changed';

/**
 * Get current configured time slots (persisted locally and synced)
 */
export function getScheduleTimeSlots(): TimeSlotConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TIMESLOTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error reading time slots from storage:', e);
  }
  return DEFAULT_TIME_SLOTS;
}

/**
 * Save customized time slots and notify all subscribers
 */
export function saveScheduleTimeSlots(slots: TimeSlotConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_TIMESLOTS, JSON.stringify(slots));
    window.dispatchEvent(new CustomEvent(EVENT_TIMESLOTS_CHANGED, { detail: slots }));
  } catch (e) {
    console.error('Error saving time slots to storage:', e);
  }
}

/**
 * Reset time slots to college default
 */
export function resetScheduleTimeSlots(): TimeSlotConfig[] {
  try {
    localStorage.removeItem(STORAGE_KEY_TIMESLOTS);
    window.dispatchEvent(new CustomEvent(EVENT_TIMESLOTS_CHANGED, { detail: DEFAULT_TIME_SLOTS }));
  } catch (e) {
    console.error('Error resetting time slots:', e);
  }
  return DEFAULT_TIME_SLOTS;
}

/**
 * Listen for time slots updates across components/tabs
 */
export function onTimeSlotsChanged(callback: (slots: TimeSlotConfig[]) => void): () => void {
  const handler = (e: Event) => {
    const custom = e as CustomEvent<TimeSlotConfig[]>;
    callback(custom.detail || getScheduleTimeSlots());
  };
  window.addEventListener(EVENT_TIMESLOTS_CHANGED, handler);
  return () => window.removeEventListener(EVENT_TIMESLOTS_CHANGED, handler);
}

/**
 * Normalize teacher name for flexible matching (removes prefixes like อ., ผศ., รศ., ดร., อาจารย์)
 */
export function normalizeTeacherName(name: string): string {
  if (!name) return '';
  return name
    .replace(/^(อาจารย์|อ\.|อ\s+|ผศ\.ดร\.|รศ\.ดร\.|ดร\.|ผศ\.|รศ\.)\s*/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Check if two teacher names match flexibly
 */
export function isTeacherMatch(name1?: string | null, name2?: string | null): boolean {
  if (!name1 || !name2) return false;
  const n1 = normalizeTeacherName(name1);
  const n2 = normalizeTeacherName(name2);
  if (!n1 || !n2) return false;
  return n1 === n2 || n1.includes(n2) || n2.includes(n1);
}

// ═══════════════════════════════════════════════════════════════════
// 1. DYNAMIC DAYS CONFIGURATION (วัน/แถวในตาราง)
// ═══════════════════════════════════════════════════════════════════
const STORAGE_KEY_DAYS = 'pbac_schedule_days_v2';
const EVENT_DAYS_CHANGED = 'pbac_schedule_days_changed';
const STORAGE_KEY_HEADER_TITLE = 'pbac_schedule_header_title';

export function getScheduleDays(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DAYS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error reading schedule days:', e);
  }
  return [...DAYS_OF_WEEK];
}

export function saveScheduleDays(days: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_DAYS, JSON.stringify(days));
    window.dispatchEvent(new CustomEvent(EVENT_DAYS_CHANGED, { detail: days }));
  } catch (e) {
    console.error('Error saving schedule days:', e);
  }
}

export function addScheduleDay(dayName: string): string[] {
  const current = getScheduleDays();
  const trimmed = dayName.trim();
  if (!trimmed || current.includes(trimmed)) return current;
  const next = [...current, trimmed];
  saveScheduleDays(next);
  return next;
}

export function renameScheduleDay(oldName: string, newName: string): string[] {
  const current = getScheduleDays();
  const trimmed = newName.trim();
  if (!trimmed) return current;
  const next = current.map(d => (d === oldName ? trimmed : d));
  saveScheduleDays(next);
  return next;
}

export function removeScheduleDay(dayName: string): string[] {
  const current = getScheduleDays();
  if (current.length <= 1) return current;
  const next = current.filter(d => d !== dayName);
  saveScheduleDays(next);
  return next;
}

export function resetScheduleDays(): string[] {
  const defaults = [...DAYS_OF_WEEK];
  saveScheduleDays(defaults);
  return defaults;
}

export function onDaysChanged(callback: (days: string[]) => void): () => void {
  const handler = (e: Event) => {
    const custom = e as CustomEvent<string[]>;
    callback(custom.detail || getScheduleDays());
  };
  window.addEventListener(EVENT_DAYS_CHANGED, handler);
  return () => window.removeEventListener(EVENT_DAYS_CHANGED, handler);
}

export function getScheduleHeaderTitle(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_HEADER_TITLE) || 'วัน / คาบ';
  } catch {
    return 'วัน / คาบ';
  }
}

export function saveScheduleHeaderTitle(title: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_HEADER_TITLE, title.trim() || 'วัน / คาบ');
    window.dispatchEvent(new CustomEvent('pbac_schedule_header_title_changed', { detail: title }));
  } catch (e) {
    console.error('Error saving header title:', e);
  }
}

// ═══════════════════════════════════════════════════════════════════
// 2. SCHEDULE VERSIONS & SNAPSHOTS (บันทึกตารางเก่า / ตารางใหม่)
// ═══════════════════════════════════════════════════════════════════
const STORAGE_KEY_VERSIONS = 'pbac_schedule_versions_v1';
const EVENT_VERSIONS_CHANGED = 'pbac_schedule_versions_changed';

export interface ScheduleVersion {
  id: string;
  name: string; // e.g. "ตารางใหม่ เทอม 2/2569", "ตารางเก่าก่อนปรับปรุง"
  department_id: string;
  department_name: string;
  department_code?: string;
  level: string; // "ปวช.1", "ปวช.2", "ปวช.3", "ปวส.1", "ปวส.2", "ปวช.", "ปวส."
  entries: ScheduleEntry[];
  days: string[];
  timeSlots: TimeSlotConfig[];
  createdAt: string;
  note?: string;
}

export function getScheduleVersions(departmentId?: string): ScheduleVersion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VERSIONS);
    if (raw) {
      const list: ScheduleVersion[] = JSON.parse(raw);
      if (Array.isArray(list)) {
        if (departmentId) {
          return list.filter(v => v.department_id === departmentId);
        }
        return list;
      }
    }
  } catch (e) {
    console.error('Error reading schedule versions:', e);
  }
  return [];
}

export function saveScheduleVersion(
  params: Omit<ScheduleVersion, 'id' | 'createdAt'>
): ScheduleVersion {
  const versions = getScheduleVersions();
  const newVersion: ScheduleVersion = {
    ...params,
    id: `ver_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    createdAt: new Date().toISOString(),
  };

  const nextList = [newVersion, ...versions];
  try {
    localStorage.setItem(STORAGE_KEY_VERSIONS, JSON.stringify(nextList));
    window.dispatchEvent(new CustomEvent(EVENT_VERSIONS_CHANGED, { detail: nextList }));
  } catch (e) {
    console.error('Error saving schedule version:', e);
  }
  return newVersion;
}

export function deleteScheduleVersion(id: string): void {
  const versions = getScheduleVersions();
  const nextList = versions.filter(v => v.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY_VERSIONS, JSON.stringify(nextList));
    window.dispatchEvent(new CustomEvent(EVENT_VERSIONS_CHANGED, { detail: nextList }));
  } catch (e) {
    console.error('Error deleting schedule version:', e);
  }
}

export function onScheduleVersionsChanged(callback: (versions: ScheduleVersion[]) => void): () => void {
  const handler = (e: Event) => {
    const custom = e as CustomEvent<ScheduleVersion[]>;
    callback(custom.detail || getScheduleVersions());
  };
  window.addEventListener(EVENT_VERSIONS_CHANGED, handler);
  return () => window.removeEventListener(EVENT_VERSIONS_CHANGED, handler);
}

// ═══════════════════════════════════════════════════════════════════
// 3. SCHEDULE TRASH BIN (ถังขยะตารางเรียนที่ลบออก พร้อมหมวดหมู่ชั้น & กู้คืน)
// ═══════════════════════════════════════════════════════════════════
const STORAGE_KEY_TRASH = 'pbac_schedule_trash_v1';
const EVENT_TRASH_CHANGED = 'pbac_schedule_trash_changed';

export interface ScheduleTrashItem {
  id: string;
  department_id: string;
  department_name: string;
  department_code: string;
  level: string; // e.g. "ปวช.1", "ปวช.2", "ปวช.3", "ปวส.1", "ปวส.2", "ปวช.", "ปวส."
  deleted_at: string;
  deleted_by?: string;
  entry_count: number;
  entries: ScheduleEntry[];
  days: string[];
  timeSlots: TimeSlotConfig[];
  reason?: string;
}

export function getScheduleTrash(): ScheduleTrashItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TRASH);
    if (raw) {
      const list: ScheduleTrashItem[] = JSON.parse(raw);
      if (Array.isArray(list)) {
        return list;
      }
    }
  } catch (e) {
    console.error('Error reading schedule trash:', e);
  }
  return [];
}

/**
 * Move current schedule of a department to trash and delete from active table
 */
export async function moveScheduleToTrash(
  dept: Department,
  entries: ScheduleEntry[],
  level?: string,
  reason?: string
): Promise<ScheduleTrashItem> {
  const trash = getScheduleTrash();
  const isHvs = dept.code.includes('-HV') || dept.name.includes('ปวส');
  const resolvedLevel = level || (isHvs ? 'ปวส.' : 'ปวช.');

  const trashItem: ScheduleTrashItem = {
    id: `trash_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    department_id: dept.id,
    department_name: dept.name,
    department_code: dept.code,
    level: resolvedLevel,
    deleted_at: new Date().toISOString(),
    entry_count: entries.length,
    entries: [...entries],
    days: getScheduleDays(),
    timeSlots: getScheduleTimeSlots(),
    reason: reason || 'ลบตารางทั้งหมดโดยผู้ดูแลระบบ/อาจารย์',
  };

  const nextTrash = [trashItem, ...trash];
  try {
    localStorage.setItem(STORAGE_KEY_TRASH, JSON.stringify(nextTrash));
    window.dispatchEvent(new CustomEvent(EVENT_TRASH_CHANGED, { detail: nextTrash }));
  } catch (e) {
    throw new Error('พื้นที่สำรองตารางไม่เพียงพอ');
  }

  // Delete from Supabase schedule_entries
  try {
    const { error, count } = await supabase.from('schedule_entries').delete({ count: 'exact' })
      .eq('department_id', dept.id).in('id', entries.map(e => e.id));
    if (error) throw error;
    if (!count) throw new Error('ไม่พบตารางในภาคเรียนนี้');
  } catch (err) {
    localStorage.setItem(STORAGE_KEY_TRASH, JSON.stringify(trash));
    window.dispatchEvent(new CustomEvent(EVENT_TRASH_CHANGED, { detail: trash }));
    throw err;
  }

  return trashItem;
}

/**
 * Restore schedule from trash back to active Supabase table
 */
export async function restoreScheduleFromTrash(trashId: string): Promise<ScheduleEntry[]> {
  const trash = getScheduleTrash();
  const target = trash.find(t => t.id === trashId);
  if (!target) throw new Error('ไม่พบข้อมูลตารางในถังขยะ');

  // Insert entries back to Supabase
  if (target.entries && target.entries.length > 0) {
    const data = await restoreDepartmentSchedule(target.department_id, target.entries);

    // Remove from trash
    const nextTrash = trash.filter(t => t.id !== trashId);
    localStorage.setItem(STORAGE_KEY_TRASH, JSON.stringify(nextTrash));
    window.dispatchEvent(new CustomEvent(EVENT_TRASH_CHANGED, { detail: nextTrash }));

    return (data as ScheduleEntry[]) || [];
  } else {
    // Remove from trash even if 0 entries
    const nextTrash = trash.filter(t => t.id !== trashId);
    localStorage.setItem(STORAGE_KEY_TRASH, JSON.stringify(nextTrash));
    window.dispatchEvent(new CustomEvent(EVENT_TRASH_CHANGED, { detail: nextTrash }));
    return [];
  }
}

export function deleteScheduleTrashItemPermanently(trashId: string): void {
  const trash = getScheduleTrash();
  const nextTrash = trash.filter(t => t.id !== trashId);
  try {
    localStorage.setItem(STORAGE_KEY_TRASH, JSON.stringify(nextTrash));
    window.dispatchEvent(new CustomEvent(EVENT_TRASH_CHANGED, { detail: nextTrash }));
  } catch (e) {
    console.error('Error permanently deleting from trash:', e);
  }
}

export function clearAllScheduleTrash(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_TRASH);
    window.dispatchEvent(new CustomEvent(EVENT_TRASH_CHANGED, { detail: [] }));
  } catch (e) {
    console.error('Error clearing trash:', e);
  }
}

export function onScheduleTrashChanged(callback: (trash: ScheduleTrashItem[]) => void): () => void {
  const handler = (e: Event) => {
    const custom = e as CustomEvent<ScheduleTrashItem[]>;
    callback(custom.detail || getScheduleTrash());
  };
  window.addEventListener(EVENT_TRASH_CHANGED, handler);
  return () => window.removeEventListener(EVENT_TRASH_CHANGED, handler);
}
