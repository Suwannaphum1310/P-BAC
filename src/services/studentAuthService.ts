import { supabase } from '@/integrations/supabase/client';

export interface PasswordHistoryItem {
  type: 'initial' | 'student_change' | 'admin_reset';
  label: string;
  password?: string;
  changedAt: string;
  changedBy: string;
  notes?: string;
}

export interface StudentCredentials {
  addressText: string;
  passwordHash: string;
  initialPassword: string;
  currentPassword?: string;
  educationLevel?: string;
  history: PasswordHistoryItem[];
  updatedAt?: string;
}

export interface StudentAuthRecord {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  avatar_url?: string | null;
  department_id?: string | null;
  address?: string | null;
  education_level?: string | null;
  updated_at?: string;
  year: number;
  gpa: number | null;
  status: string;
  initial_password?: string;
  password_hash?: string;
}

interface StudentSession {
  user: any;
  student: StudentAuthRecord;
  token?: string;
  timestamp: number;
  startedAt?: number;
}

const STUDENT_PROFILE_PREFIX = 'pbac_student_profile_';
const STORAGE_SESSION_KEY = 'pbac_student_session';

// Pure JavaScript SHA-256 fallback for non-secure HTTP (e.g. mobile on LAN).
function sha256Js(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const unescaped = unescape(encodeURIComponent(ascii));
  const bytes: number[] = [];
  for (let i = 0; i < unescaped.length; i++) {
    bytes.push(unescaped.charCodeAt(i));
  }

  const bitLength = bytes.length * 8;

  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) {
    bytes.push(0);
  }

  const highBits = Math.floor(bitLength / 0x100000000);
  const lowBits = bitLength >>> 0;

  for (let i = 24; i >= 0; i -= 8) bytes.push((highBits >>> i) & 0xff);
  for (let i = 24; i >= 0; i -= 8) bytes.push((lowBits >>> i) & 0xff);

  const W = new Array(64);

  for (let chunk = 0; chunk < bytes.length; chunk += 64) {
    for (let i = 0; i < 16; i++) {
      const idx = chunk + i * 4;
      W[i] = ((bytes[idx] << 24) | (bytes[idx + 1] << 16) | (bytes[idx + 2] << 8) | bytes[idx + 3]) >>> 0;
    }

    for (let i = 16; i < 64; i++) {
      const s0 = (rightRotate(W[i - 15], 7) ^ rightRotate(W[i - 15], 18) ^ (W[i - 15] >>> 3)) >>> 0;
      const s1 = (rightRotate(W[i - 2], 17) ^ rightRotate(W[i - 2], 19) ^ (W[i - 2] >>> 10)) >>> 0;
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let a = H[0];
    let b = H[1];
    let c = H[2];
    let d = H[3];
    let e = H[4];
    let f = H[5];
    let g = H[6];
    let h = H[7];

    for (let i = 0; i < 64; i++) {
      const S1 = (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map(val => val.toString(16).padStart(8, '0')).join('');
}

export async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto?.subtle && typeof crypto.subtle.digest === 'function') {
    try {
      const msgUint8 = new TextEncoder().encode(password);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fall through to pure JS fallback
    }
  }
  return sha256Js(password);
}

// Generate an easy 6-digit random password (e.g. '482910')
export function generateEasyPassword(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

const asRecord = (value: unknown): Record<string, any> => (
  value && typeof value === 'object' ? (value as Record<string, any>) : {}
);

export const studentAuthService = {
  /**
   * Extract clean plain-text address from either a raw address string or a
   * legacy packed JSON credential blob.
   */
  extractAddressText(rawAddress: string | null | undefined): string {
    if (!rawAddress) return '';
    const trimmed = rawAddress.trim();
    if (!trimmed) return '';

    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        return typeof parsed.addressText === 'string' ? parsed.addressText : '';
      } catch {
        return '';
      }
    }

    return rawAddress;
  },

  /**
   * Legacy parser kept for compatibility. Credentials are no longer stored in
   * the address field, so only the address text is returned.
   */
  parseCredentials(rawAddress: string | null): StudentCredentials {
    return {
      addressText: this.extractAddressText(rawAddress),
      passwordHash: '',
      initialPassword: '',
      currentPassword: '',
      history: [],
    };
  },

  /**
   * Legacy packer kept for compatibility. It only ever writes plain address text.
   */
  packCredentials(
    addressText: string,
    _passwordHash?: string,
    _initialPassword?: string,
    _history?: PasswordHistoryItem[],
    _currentPassword?: string,
    _educationLevel?: string
  ): string {
    return addressText || '';
  },

  /**
   * Credential metadata for admin UI. Passwords are never returned.
   */
  getStudentCredentialInfo(rawAddress: string | null) {
    return {
      hasCustomPassword: true,
      initialPassword: '',
      currentPassword: '',
      history: [] as PasswordHistoryItem[],
      addressText: this.extractAddressText(rawAddress),
    };
  },

  /**
   * Deprecated: credentials now live in the student_credentials table.
   */
  async resolveFullCredentials(
    _firstName: string,
    _lastName: string,
    currentAddress: string | null,
    _studentId?: string
  ): Promise<StudentCredentials> {
    return this.parseCredentials(currentAddress);
  },

  getStudentProfileOverride(studentId?: string | null): Partial<StudentAuthRecord> & { updatedAt?: string } | null {
    if (!studentId || typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(`${STUDENT_PROFILE_PREFIX}${studentId.trim().toUpperCase()}`);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  saveStudentProfileOverride(
    studentId: string,
    patch: Partial<Pick<StudentAuthRecord, 'first_name' | 'last_name' | 'email' | 'phone' | 'avatar_url'>>
  ): void {
    if (!studentId || typeof localStorage === 'undefined') return;
    try {
      const key = `${STUDENT_PROFILE_PREFIX}${studentId.trim().toUpperCase()}`;
      const existing = this.getStudentProfileOverride(studentId) || {};
      localStorage.setItem(key, JSON.stringify({
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      console.warn('Could not cache student profile override:', err);
    }
  },

  mergeStudentProfile<T extends Partial<StudentAuthRecord> | null>(student: T): T {
    if (!student) return student;
    const override = this.getStudentProfileOverride(student.student_id);
    if (!override) return student;

    const dbUpdated = student.updated_at ? new Date(student.updated_at).getTime() : 0;
    const localUpdated = override.updatedAt ? new Date(override.updatedAt).getTime() : 0;

    if (dbUpdated && localUpdated && dbUpdated - localUpdated > 5000) {
      return student;
    }

    return {
      ...student,
      first_name: override.first_name ?? student.first_name,
      last_name: override.last_name ?? student.last_name,
      email: override.email !== undefined ? override.email : student.email,
      phone: override.phone !== undefined ? override.phone : student.phone,
      avatar_url: override.avatar_url !== undefined ? override.avatar_url : student.avatar_url,
    } as T;
  },

  async enrichStudentWithApplication<T extends Partial<StudentAuthRecord>>(student: T): Promise<T> {
    return this.mergeStudentProfile(student);
  },

  /**
   * Resolve the current student from the saved local session and, when a
   * server session token exists, refresh the profile through student_profile.
   * The students table is staff-only after the privacy migration, so the
   * token RPC is the only safe way for a student to read their own row.
   */
  async getCurrentStudent(_user: any) {
    const saved = this.getSavedSession();
    if (!saved?.student) return null;

    if (saved.token) {
      const { data, error } = await supabase.rpc('student_profile', {
        _token: saved.token,
      });
      const result = asRecord(data);

      if (!error && result.ok) {
        const serverStudent = asRecord(result.student) as Partial<StudentAuthRecord>;
        this.updateSavedStudentSession(serverStudent);
        return this.mergeStudentProfile({ ...saved.student, ...serverStudent } as StudentAuthRecord);
      }

      if (!error && result.error === 'invalid_session') {
        // Token expired or was revoked (e.g. admin reset the password).
        localStorage.removeItem(STORAGE_SESSION_KEY);
        return null;
      }
    }

    return this.mergeStudentProfile(saved.student);
  },

  getSavedSession(): StudentSession | null {
    try {
      const saved = localStorage.getItem(STORAGE_SESSION_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as StudentSession;
      if (parsed?.student) {
        // Older sessions may lack both timestamps. Establish one stable cache
        // identity before profile refresh updates the last activity timestamp.
        if (parsed.token && parsed.startedAt == null && parsed.timestamp == null) {
          parsed.timestamp = Date.now();
          try {
            localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(parsed));
          } catch {
            // Keep the readable session usable even when storage is full.
          }
        }
        parsed.student = this.mergeStudentProfile(parsed.student);
      }
      return parsed;
    } catch {
      return null;
    }
  },

  updateSavedStudentSession(partial: Partial<StudentAuthRecord>): StudentAuthRecord | null {
    try {
      const saved = this.getSavedSession();
      if (!saved?.student) return null;

      const updatedStudent: StudentAuthRecord = { ...saved.student, ...partial };

      if (updatedStudent.student_id) {
        this.saveStudentProfileOverride(updatedStudent.student_id, {
          first_name: updatedStudent.first_name,
          last_name: updatedStudent.last_name,
          email: updatedStudent.email,
          phone: updatedStudent.phone,
          avatar_url: updatedStudent.avatar_url,
        });
      }

      const fullName = `${updatedStudent.first_name || ''} ${updatedStudent.last_name || ''}`.trim();
      const updatedUser = saved.user
        ? {
            ...saved.user,
            email: updatedStudent.email || saved.user.email,
            user_metadata: {
              ...saved.user.user_metadata,
              first_name: updatedStudent.first_name,
              last_name: updatedStudent.last_name,
              full_name: fullName,
              avatar_url: updatedStudent.avatar_url ?? saved.user.user_metadata?.avatar_url,
            },
          }
        : saved.user;

      localStorage.setItem(
        STORAGE_SESSION_KEY,
        JSON.stringify({
          ...saved,
          user: updatedUser,
          student: updatedStudent,
          startedAt: saved.startedAt ?? saved.timestamp,
          timestamp: Date.now(),
        })
      );
      return updatedStudent;
    } catch (err) {
      console.warn('Could not update saved student session:', err);
      return null;
    }
  },

  /**
   * Persist profile updates through the server-side session token.
   */
  async updateStudentProfile(
    target: {
      id: string;
      student_id?: string | null;
      currentFirstName?: string;
      currentLastName?: string;
      currentEmail?: string | null;
    },
    updates: {
      first_name?: string;
      last_name?: string;
      email?: string | null;
      phone?: string | null;
      avatar_url?: string | null;
    }
  ): Promise<{ error: Error | null; dbPersisted: boolean }> {
    const payload: Record<string, string | null> = {};
    if (updates.first_name !== undefined) payload.first_name = updates.first_name;
    if (updates.last_name !== undefined) payload.last_name = updates.last_name;
    if (updates.email !== undefined) payload.email = updates.email || null;
    if (updates.phone !== undefined) payload.phone = updates.phone || null;
    if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url;

    let dbPersisted = false;
    const saved = this.getSavedSession();

    if (saved?.token) {
      const { data, error } = await supabase.rpc('student_update_profile', {
        _token: saved.token,
        _patch: payload,
      });
      const result = asRecord(data);
      if (error) {
        console.warn('student_update_profile failed:', error.message);
      } else if (result.ok) {
        dbPersisted = true;
        const serverStudent = asRecord(result.student);
        if (serverStudent.id) {
          this.updateSavedStudentSession(serverStudent as Partial<StudentAuthRecord>);
        }
      }
    }

    if (target.student_id) {
      this.saveStudentProfileOverride(target.student_id, payload as Partial<StudentAuthRecord>);
    }
    this.updateSavedStudentSession(payload as Partial<StudentAuthRecord>);

    return { error: null, dbPersisted };
  },

  logout() {
    const saved = this.getSavedSession();
    if (saved?.token) {
      void supabase.rpc('student_logout', { _token: saved.token }).then(({ error }) => {
        if (error) console.warn('student_logout failed:', error.message);
      });
    }
    localStorage.removeItem(STORAGE_SESSION_KEY);
  },

  clearSession() {
    this.logout();
  },

  /**
   * Login with Student ID or Email and Password via server-side RPC.
   */
  async login(studentIdOrEmail: string, passwordInput: string): Promise<{ success: boolean; user?: any; student?: any; error?: string }> {
    try {
      const identifier = studentIdOrEmail.trim();
      if (!identifier) {
        return { success: false, error: 'กรุณากรอกรหัสนักศึกษา หรือ อีเมล' };
      }
      if (!passwordInput) {
        return { success: false, error: 'กรุณากรอกรหัสผ่าน' };
      }

      const { data, error } = await supabase.rpc('student_login', {
        _identifier: identifier,
        _password: passwordInput,
      });

      if (error) {
        console.error('Student login RPC error:', error);
        return { success: false, error: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง' };
      }

      const result = asRecord(data);
      if (!result.ok) {
        switch (result.error) {
          case 'not_found':
            return { success: false, error: 'ไม่พบข้อมูลนักศึกษาด้วยรหัส หรือ อีเมลนี้ กรุณาตรวจสอบอีกครั้ง' };
          case 'no_password':
            return { success: false, error: 'บัญชีนี้ยังไม่ได้รับรหัสผ่าน กรุณาติดต่อฝ่ายทะเบียน' };
          case 'invalid_password':
            return { success: false, error: 'รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบรหัสผ่านอีกครั้ง หรือใช้เมนูลืมรหัสผ่าน' };
          case 'suspended':
            return { success: false, error: 'บัญชีนักศึกษานี้พ้นสภาพการศึกษาแล้ว กรุณาติดต่อฝ่ายทะเบียน' };
          default:
            return { success: false, error: 'ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง' };
        }
      }

      const student = asRecord(result.student) as StudentAuthRecord;
      const enrichedStudent = await this.enrichStudentWithApplication(student);
      const { userSession, student: savedStudent } = this.persistStudentSession(enrichedStudent, result.token);
      return { success: true, user: userSession, student: savedStudent };
    } catch (err: any) {
      console.error('Student login error:', err);
      return { success: false, error: err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' };
    }
  },

  persistStudentSession(enrichedStudent: any, token?: string) {
    const userSession = {
      id: enrichedStudent.id,
      email: enrichedStudent.email || `${(enrichedStudent.student_id || 'student').toLowerCase()}@student.pbac.ac.th`,
      role: 'student',
      user_metadata: {
        role: 'student',
        student_id: enrichedStudent.student_id,
        first_name: enrichedStudent.first_name,
        last_name: enrichedStudent.last_name,
        department_id: enrichedStudent.department_id,
        year: enrichedStudent.year,
        avatar_url: enrichedStudent.avatar_url || null,
      },
      app_metadata: {
        provider: 'pbac_student_id',
      },
    };

    localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify({
      user: userSession,
      student: enrichedStudent,
      token,
      timestamp: Date.now(),
    }));

    return { userSession, student: enrichedStudent };
  },

  async prepareStudentForLogin(studentRecord: any): Promise<{ success: boolean; student?: any; error?: string }> {
    if (!studentRecord?.id && !studentRecord?.student_id) {
      return { success: false, error: 'ไม่พบข้อมูลนักศึกษาสำหรับเข้าสู่ระบบ' };
    }
    return { success: true, student: this.mergeStudentProfile(studentRecord) };
  },

  /**
   * Admin/Teacher instant switch into a student account.
   * The server issues a short-lived student session token for profile actions.
   */
  async loginAsStudent(studentRecord: any): Promise<{ success: boolean; user?: any; student?: any; error?: string }> {
    const prep = await this.prepareStudentForLogin(studentRecord);
    if (!prep.success || !prep.student) {
      return { success: false, error: prep.error };
    }

    let token: string | undefined;
    if (prep.student.id) {
      const { data, error } = await supabase.rpc('admin_issue_student_session', {
        _student_db_id: prep.student.id,
      });
      const result = asRecord(data);
      if (error || !result.ok) {
        return { success: false, error: 'ไม่สามารถเปิดเซสชันนักศึกษาได้' };
      }
      token = result.token;
    }

    const { userSession, student: savedStudent } = this.persistStudentSession(prep.student, token);
    return { success: true, user: userSession, student: savedStudent };
  },

  /**
   * Change password using the current session (old password) or, when no
   * session exists, the forgot-password verification path.
   */
  async changePassword(
    studentId: string,
    verificationInput: string,
    newPasswordInput: string
  ): Promise<{ success: boolean; error?: string; verifiedBy?: string }> {
    const cleanNewPass = newPasswordInput?.trim();
    if (!cleanNewPass || cleanNewPass.length < 4) {
      return { success: false, error: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร' };
    }

    try {
      const saved = this.getSavedSession();
      const canUseSession = Boolean(
        saved?.token &&
        saved.student?.student_id &&
        saved.student.student_id.toLowerCase() === studentId.trim().toLowerCase()
      );

      if (canUseSession && saved?.token) {
        const { data, error } = await supabase.rpc('student_change_password', {
          _token: saved.token,
          _old_password: verificationInput,
          _new_password: cleanNewPass,
        });
        const result = asRecord(data);
        if (error) {
          return { success: false, error: 'เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน' };
        }
        if (!result.ok) {
          return {
            success: false,
            error: result.error === 'invalid_password'
              ? 'รหัสผ่านเดิมไม่ถูกต้อง'
              : 'ไม่สามารถเปลี่ยนรหัสผ่านได้ กรุณาเข้าสู่ระบบใหม่',
          };
        }
        return { success: true, verifiedBy: 'password' };
      }

      const { data, error } = await supabase.rpc('student_forgot_password', {
        _student_id: studentId.trim(),
        _verification: verificationInput.trim(),
        _new_password: cleanNewPass,
      });
      const result = asRecord(data);
      if (error) {
        return { success: false, error: 'เกิดข้อผิดพลาดในการรีเซ็ตรหัสผ่าน' };
      }
      if (!result.ok) {
        return {
          success: false,
          error: result.error === 'weak_password'
            ? 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร'
            : 'ข้อมูลยืนยันตัวตนไม่ถูกต้อง (กรุณาระบุรหัสผ่านเดิม อีเมลที่ลงทะเบียน หรือเลขบัตรประชาชน 13 หลัก)',
        };
      }
      return { success: true, verifiedBy: 'reset' };
    } catch (err: any) {
      console.error('Change password error:', err);
      return { success: false, error: err.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ' };
    }
  },

  /**
   * Admin updates a student ID and/or resets the password.
   */
  async adminUpdateCredentials(
    studentDbId: string,
    updates: { newStudentId?: string; newPassword?: string }
  ): Promise<{ success: boolean; studentId?: string; newPassword?: string; error?: string }> {
    try {
      const { data: student, error: findError } = await supabase
        .from('students')
        .select('id, student_id')
        .eq('id', studentDbId)
        .single();

      if (findError || !student) {
        return { success: false, error: 'ไม่พบข้อมูลนักศึกษา' };
      }

      let finalStudentId = student.student_id;

      if (updates.newStudentId && updates.newStudentId.trim() && updates.newStudentId.trim() !== student.student_id) {
        const cleanId = updates.newStudentId.trim();
        const { data: existing } = await supabase
          .from('students')
          .select('id')
          .ilike('student_id', cleanId)
          .neq('id', studentDbId)
          .maybeSingle();

        if (existing) {
          return {
            success: false,
            error: `รหัสนักศึกษา "${cleanId}" มีอยู่แล้วในระบบ กรุณาระบุรหัสอื่นที่ไม่ซ้ำกัน`,
          };
        }

        const { error: idError } = await supabase
          .from('students')
          .update({ student_id: cleanId })
          .eq('id', studentDbId);

        if (idError) {
          return { success: false, error: idError.message };
        }
        finalStudentId = cleanId;
      }

      const finalPassword = updates.newPassword?.trim();
      if (finalPassword) {
        if (finalPassword.length < 4) {
          return { success: false, error: 'รหัสผ่านต้องมีความยาวอย่างน้อย 4 ตัวอักษร' };
        }

        const { data, error } = await supabase.rpc('admin_set_student_password', {
          _student_db_id: studentDbId,
          _new_password: finalPassword,
        });
        const result = asRecord(data);
        if (error || !result.ok) {
          return {
            success: false,
            error: result.error === 'forbidden'
              ? 'คุณไม่มีสิทธิ์ตั้งรหัสผ่านนักศึกษา'
              : 'ไม่สามารถตั้งรหัสผ่านได้',
          };
        }
      }

      const saved = this.getSavedSession();
      if (saved?.student?.id === studentDbId && finalStudentId !== saved.student.student_id) {
        this.updateSavedStudentSession({ student_id: finalStudentId });
      }

      return { success: true, studentId: finalStudentId, newPassword: finalPassword };
    } catch (err: any) {
      console.error('adminUpdateCredentials error:', err);
      return { success: false, error: err.message || 'ไม่สามารถอัปเดตข้อมูลได้' };
    }
  },

  async adminResetPassword(studentDbId: string, customNewPassword?: string): Promise<{ success: boolean; newPassword?: string; error?: string }> {
    const newPass = customNewPassword || generateEasyPassword();
    const res = await this.adminUpdateCredentials(studentDbId, { newPassword: newPass });
    return { success: res.success, newPassword: res.newPassword || newPass, error: res.error };
  },

  async saveStudentEducationLevel(studentDbId: string, educationLevel: string): Promise<void> {
    try {
      await supabase
        .from('students')
        .update({ education_level: educationLevel || null })
        .eq('id', studentDbId);
    } catch (e) {
      console.warn('saveStudentEducationLevel warning:', e);
    }
  },

  /**
   * Admin sets the initial password when approving an application.
   * The generated password is returned once so it can be shown to the applicant.
   */
  async setupInitialStudentCredentials(
    studentDbId: string,
    customInitialPassword?: string,
    _applicationId?: string,
    educationLevel?: string
  ): Promise<{ initialPassword: string }> {
    const initPass = customInitialPassword || generateEasyPassword();

    const { data, error } = await supabase.rpc('admin_set_student_password', {
      _student_db_id: studentDbId,
      _new_password: initPass,
    });
    const result = asRecord(data);

    if (error || !result.ok) {
      throw new Error(result.error === 'forbidden' ? 'ไม่มีสิทธิ์ตั้งรหัสผ่านนักศึกษา' : 'ไม่สามารถตั้งรหัสผ่านเริ่มต้นได้');
    }

    if (educationLevel) {
      await this.saveStudentEducationLevel(studentDbId, educationLevel);
    }

    return { initialPassword: initPass };
  },
};
