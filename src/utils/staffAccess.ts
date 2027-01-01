// Keep the existing Supabase enum. Website roles do not grant Supabase project membership.
export const dutyLabels = {
  news: 'ข่าวประชาสัมพันธ์',
  slides: 'สไลด์หน้าแรก',
  calendar: 'ปฏิทินกิจกรรม',
  documents: 'เอกสารและคู่มือ',
  registrar: 'ทะเบียนนักศึกษาและรับสมัคร',
  academic: 'วิชาการและจัดตารางเรียนทั้งวิทยาลัย',
  personnel: 'ทำเนียบและบัญชีครู',
} as const;

export type Duty = keyof typeof dutyLabels;
export const duties = Object.keys(dutyLabels) as Duty[];
export const managementDuties: Duty[] = ['registrar', 'academic', 'personnel'];
export const levelLabels = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  teacher: 'ครูผู้สอน',
  student: 'นักศึกษา',
};
export type StaffAccess = {
  level: keyof typeof levelLabels;
  duties: Duty[];
};

export function resolveAccess(role: string | null, assignment?: { level: string; duties: string[] } | null): StaffAccess | null {
  if (role === 'admin') return { level: 'super_admin', duties: [] };
  if (role === 'student') return { level: 'student', duties: [] };
  if (role !== 'teacher') return null;
  const level = assignment?.level === 'admin' ? 'admin' : 'teacher';
  return { level, duties: duties.filter(d => assignment?.duties?.includes(d) &&
    (level === 'admin' || !managementDuties.includes(d))) };
}

export function hasDuty(access: StaffAccess, duty: Duty) {
  return access.level === 'super_admin' || (access.level !== 'student' && access.duties.includes(duty));
}

const routes = new Map<string, Duty | 'staff' | 'super_admin'>([
  ['/dashboard', 'staff'], ['/dashboard/schedule', 'staff'],
  ['/dashboard/attendance', 'staff'], ['/dashboard/grades', 'staff'],
  ['/dashboard/news', 'news'], ['/dashboard/hero-slides', 'slides'],
  ['/dashboard/calendar', 'calendar'], ['/dashboard/documents', 'documents'],
  ['/dashboard/students', 'registrar'], ['/dashboard/applications', 'registrar'],
  ['/dashboard/term', 'academic'], ['/dashboard/subjects', 'academic'], ['/dashboard/programs', 'academic'],
  ['/dashboard/rooms', 'academic'], ['/dashboard/teachers', 'personnel'],
  ['/dashboard/user-roles', 'personnel'],
]);

export function canVisit(access: StaffAccess | null, path: string) {
  if (!access || access.level === 'student') return false;
  const need = routes.get(path.toLowerCase().replace(/\/+$/, ''));
  if (!need) return false;
  if (need === 'super_admin') return access.level === 'super_admin';
  return need === 'staff' || hasDuty(access, need);
}
