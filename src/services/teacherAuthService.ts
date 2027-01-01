import { supabase } from '@/integrations/supabase/client';
import { generateStudentPassword } from '@/services/studentAuthService';

// ค่า marker เดิมในอดีต ใช้สำหรับล้างข้อมูลเก่าออกจาก bio สาธารณะเท่านั้น
const LEGACY_AUTH_MARKER_REGEX = /\s*<!--PBAC_AUTH:([\s\S]*?)-->\s*/g;

export type StaffRole = 'admin' | 'teacher';
export type AccountStatus = 'active' | 'inactive';

export interface TeacherDirectoryRecord {
  id: string;
  user_id?: string | null;
  employee_code?: string | null;
  status?: AccountStatus | string | null;
  name: string;
  email: string | null;
  phone: string | null;
  department_id: string | null;
  avatar_url: string | null;
  position: string | null;
  bio: string | null;
  education: string | null;
  specialization: string | null;
  display_order: number | null;
  is_active: boolean | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateTeacherAccountParams {
  source?: 'excel';
  teacherId?: string;
  fullName: string;
  email: string;
  password: string;
  position?: string;
  phone?: string;
  departmentId?: string | null;
  employeeCode?: string | null;
}

export interface CreateTeacherAccountResult {
  success: boolean;
  email: string;
  password: string;
  role: 'teacher';
  teacher: TeacherDirectoryRecord;
}

interface CreateTeacherFunctionResponse {
  success?: boolean;
  email?: string;
  temp_password?: string;
  password?: string;
  role?: 'teacher';
  teacher: TeacherDirectoryRecord;
  error?: string;
}

export const generateTeacherPassword = (): string => generateStudentPassword() + 'Aa!';

export const normalizeTeacherEmail = (raw: string): string => {
  const clean = raw.trim().toLowerCase();
  if (!clean) return '';
  return clean.includes('@') ? clean : `${clean}@pbac.ac.th`;
};

/**
 * ตัด metadata เก่าที่เคยฝังใน bio ออก เพื่อไม่ให้ข้อมูลรับรองเก่าหลุดสู่หน้าสาธารณะ
 */
export const extractBioText = (rawBio?: string | null): string => {
  if (!rawBio) return '';
  return rawBio.replace(LEGACY_AUTH_MARKER_REGEX, '').trim();
};

const invokeTeacherFunction = async <T,>(body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.functions.invoke('create-teacher', { body });

  if (error) {
    let message = error.message || 'เรียกใช้บริการจัดการบัญชีอาจารย์ไม่สำเร็จ';
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try {
        const payload = await context.json();
        if (payload?.error) message = String(payload.error);
      } catch {
        // ใช้ข้อความเดิม
      }
    }
    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(String(data.error));
  }

  return data as T;
};

const fetchTeacherRecord = async (teacherId: string): Promise<TeacherDirectoryRecord> => {
  const { data, error } = await (supabase.from('teachers') as any)
    .select('*')
    .eq('id', teacherId)
    .single();

  if (error || !data) {
    throw new Error('ไม่พบข้อมูลอาจารย์ในระบบ');
  }

  return data as TeacherDirectoryRecord;
};

const cleanLegacyCredentials = async (teacher: TeacherDirectoryRecord): Promise<TeacherDirectoryRecord> => {
  const cleanBio = extractBioText(teacher.bio) || null;
  if (cleanBio === (teacher.bio || null)) return teacher;

  const { data, error } = await (supabase.from('teachers') as any)
    .update({ bio: cleanBio })
    .eq('id', teacher.id)
    .select()
    .single();

  if (error) return teacher;
  return data as TeacherDirectoryRecord;
};

export const teacherAuthService = {
  extractBioText,
  normalizeTeacherEmail,
  generateTeacherPassword,

  async createOrAssignAccount(params: CreateTeacherAccountParams): Promise<CreateTeacherAccountResult> {
    const cleanName = params.fullName.trim();
    const normalizedEmail = normalizeTeacherEmail(params.email);
    const cleanPassword = params.password.trim();
    const cleanPosition = params.position?.trim() || 'อาจารย์ผู้สอน';
    const cleanPhone = params.phone?.trim() || '';
    const cleanEmployeeCode = params.employeeCode?.trim() || null;

    if (!cleanName) {
      throw new Error('กรุณากรอกชื่อ-นามสกุลอาจารย์');
    }
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('รูปแบบอีเมลไม่ถูกต้อง');
    }
    if (cleanPassword.length < 6) {
      throw new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    }

    const res = await invokeTeacherFunction<CreateTeacherFunctionResponse>({
      action: 'create',
      source: params.source,
      teacher_id: params.teacherId || null,
      full_name: cleanName,
      email: normalizedEmail,
      temp_password: cleanPassword,
      department_id: params.departmentId || null,
      employee_code: cleanEmployeeCode,
      position: cleanPosition,
      phone: cleanPhone || null,
    });

    if (!res?.teacher) {
      throw new Error('สร้างบัญชีอาจารย์ไม่สำเร็จ');
    }

    return {
      success: true,
      email: res.email || normalizedEmail,
      password: res.temp_password || res.password || cleanPassword,
      role: 'teacher',
      teacher: res.teacher,
    };
  },

  async resetPassword(
    teacherId: string,
    newPassword: string
  ): Promise<{ teacher: TeacherDirectoryRecord }> {
    const cleanPassword = newPassword.trim();
    if (cleanPassword.length < 6) {
      throw new Error('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
    }

    await invokeTeacherFunction<{ success: boolean }>({
      action: 'reset_password',
      teacher_id: teacherId,
      temp_password: cleanPassword,
    });

    const teacher = await fetchTeacherRecord(teacherId);
    return { teacher };
  },

  async updateAccountRole(teacherId: string, newRole: StaffRole): Promise<TeacherDirectoryRecord> {
    await invokeTeacherFunction<{ success: boolean }>({
      action: 'set_role',
      teacher_id: teacherId,
      role: newRole,
    });

    const teacher = await fetchTeacherRecord(teacherId);
    return cleanLegacyCredentials(teacher);
  },

  async setAccountStatus(
    teacherId: string,
    status: AccountStatus
  ): Promise<TeacherDirectoryRecord> {
    await invokeTeacherFunction<{ success: boolean }>({
      action: 'set_status',
      teacher_id: teacherId,
      status,
    });

    return fetchTeacherRecord(teacherId);
  },
};
