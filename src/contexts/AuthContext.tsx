import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { studentAuthService, StudentAuthRecord } from '@/services/studentAuthService';
import { resetEntranceAnimation } from '@/hooks/useEntranceAnimation';
import { stripBase } from '@/utils/basePath';
import {
  optimizeImageForUpload,
  extensionForMimeType,
  PUBLIC_MEDIA_CACHE_CONTROL,
} from '@/utils/mediaUtils';

export type AppRole = 'admin' | 'teacher' | 'student';
export type AccountStatus = 'active' | 'inactive';

interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  position: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  status: AccountStatus;
  must_change_password: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  roleLoading: boolean;
  profileLoading: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isStudent: boolean;
  signIn: (email: string, password: string) => Promise<{
    error: Error | null;
    role?: AppRole | null;
    mustChangePassword?: boolean;
    accountStatus?: AccountStatus;
  }>;
  signInStudent: (studentIdOrEmail: string, passwordInput: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: Error | null }>;
  uploadAvatar: (file: File) => Promise<{ url: string | null; error: Error | null }>;
}

const TEACHER_PROFILE_CACHE_PREFIX = 'pbac_teacher_profile_';

const isUuidString = (value?: string | null): boolean =>
  Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value));

export const getCachedTeacherProfile = (email?: string | null): Partial<Profile> | null => {
  if (!email || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${TEACHER_PROFILE_CACHE_PREFIX}${email.trim().toLowerCase()}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveCachedTeacherProfile = (email?: string | null, data?: Partial<Profile>) => {
  if (!email || !data || typeof localStorage === 'undefined') return;
  try {
    const key = `${TEACHER_PROFILE_CACHE_PREFIX}${email.trim().toLowerCase()}`;
    const existing = getCachedTeacherProfile(email) || {};
    localStorage.setItem(key, JSON.stringify({ ...existing, ...data }));
  } catch {}
};

const syncSavedTeacherSession = (data: Partial<Profile> & { id?: string; role?: AppRole | null }) => {
  if (typeof localStorage === 'undefined') return;
  try {
    const existingRaw = localStorage.getItem('pbac_teacher_session');
    if (!existingRaw) return;
    const existing = JSON.parse(existingRaw);
    localStorage.setItem(
      'pbac_teacher_session',
      JSON.stringify({
        ...existing,
        ...data,
      })
    );
  } catch {}
};

export const fetchTeacherDirectoryByEmail = async (email?: string | null) => {
  if (!email) return null;
  try {
    const { data } = await (supabase.from('teachers') as any)
      .select('id, name, email, phone, position, avatar_url')
      .ilike('email', email.trim())
      .limit(1)
      .maybeSingle();
    return data || null;
  } catch {
    return null;
  }
};

export const resolveTeacherName = (email?: string | null, metaName?: string | null): string => {
  const cleanMeta = metaName?.trim();
  const genericNames = new Set(['อาจารย์ผู้สอน', 'อาจารย์ใหม่', 'ผู้ดูแลระบบ']);
  if (cleanMeta && !genericNames.has(cleanMeta)) {
    return cleanMeta;
  }
  if (email && email.includes('@')) {
    return email.split('@')[0];
  }
  return cleanMeta || 'อาจารย์ผู้สอน';
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [resolvedRole, setResolvedRole] = useState<{ uid: string; role: AppRole } | null>(null);
  const role = resolvedRole && resolvedRole.uid === user?.id ? resolvedRole.role : null;
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const signingInRef = useRef(false);
  const lastInactiveToastRef = useRef(0);

  const fetchProfile = async (
    userId: string,
    userEmail?: string | null,
    userMeta?: Record<string, any> | null
  ) => {
    setProfileLoading(true);
    const email = userEmail || user?.email || null;
    const lowerEmail = (email || '').toLowerCase();
    const meta = userMeta || user?.user_metadata || {};
    const defaultPosition = 'อาจารย์ผู้สอน';
    const cached = getCachedTeacherProfile(email);

    try {
      let dbProfile: any = null;
      if (isUuidString(userId)) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();
        if (!error && data) {
          dbProfile = data;
        }
      }

      const teacherRow =
        !dbProfile?.full_name || !dbProfile?.avatar_url || !dbProfile?.phone
          ? await fetchTeacherDirectoryByEmail(email)
          : null;

      let nonDemoSessionData: any = null;
      try {
        const savedTeacher = localStorage.getItem('pbac_teacher_session');
        if (savedTeacher) {
          const parsed = JSON.parse(savedTeacher);
          const sameEmail =
            !email || !parsed?.email || parsed.email.toLowerCase() === lowerEmail;
          if (sameEmail && (!isUuidString(userId) || !String(parsed?.id || '').startsWith('demo_'))) {
            nonDemoSessionData = parsed;
          }
        }
      } catch {}

      const mergedProfile: Profile = {
        id: dbProfile?.id || userId,
        user_id: userId,
        full_name:
          dbProfile?.full_name ||
          cached?.full_name ||
          meta?.full_name ||
          teacherRow?.name ||
          nonDemoSessionData?.full_name ||
          resolveTeacherName(email, meta?.full_name),
        // Once a profile row exists, the database is authoritative for position.
        // Falling back to cached/directory data here made admins inherit a stale
        // "อาจารย์ผู้สอน" value from a previous teacher session.
        position: dbProfile
          ? dbProfile.position
          : cached?.position ||
            meta?.position ||
            teacherRow?.position ||
            nonDemoSessionData?.position ||
            defaultPosition,
        email: dbProfile?.email || email || cached?.email || nonDemoSessionData?.email || null,
        phone:
          dbProfile?.phone ??
          cached?.phone ??
          meta?.phone ??
          teacherRow?.phone ??
          nonDemoSessionData?.phone ??
          null,
        avatar_url:
          dbProfile?.avatar_url ||
          cached?.avatar_url ||
          meta?.avatar_url ||
          teacherRow?.avatar_url ||
          nonDemoSessionData?.avatar_url ||
          null,
        status: dbProfile?.status === 'inactive' ? 'inactive' : 'active',
        must_change_password: dbProfile ? Boolean(dbProfile.must_change_password) : false,
      };

      saveCachedTeacherProfile(mergedProfile.email || email, mergedProfile);
      syncSavedTeacherSession({
        full_name: mergedProfile.full_name,
        position: mergedProfile.position,
        email: mergedProfile.email,
        phone: mergedProfile.phone,
        avatar_url: mergedProfile.avatar_url,
      });
      setProfile(mergedProfile);
      return mergedProfile;
    } catch (e) {
      console.warn('fetchProfile error:', e);
      const fallbackProfile: Profile = {
        id: userId,
        user_id: userId,
        full_name: cached?.full_name || meta?.full_name || resolveTeacherName(email, meta?.full_name),
        position: cached?.position || meta?.position || defaultPosition,
        email: email || cached?.email || null,
        phone: cached?.phone ?? meta?.phone ?? null,
        avatar_url: cached?.avatar_url || meta?.avatar_url || null,
        status: 'active',
        must_change_password: false,
      };
      setProfile(fallbackProfile);
      return fallbackProfile;
    } finally {
      setProfileLoading(false);
    }
  };

  const fetchUserRole = async (userId: string, isSilent = false, userEmail?: string | null): Promise<AppRole | null> => {
    console.log('[AuthContext] Fetching role for userId:', userId, 'isSilent:', isSilent);
    if (!isSilent) {
      setRoleLoading(true);
    }
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      console.log('[AuthContext] Role query result - data:', data, 'error:', error);

      if (!error && data?.role) {
        console.log('[AuthContext] Setting role to:', data.role);
        setResolvedRole({ uid: userId, role: data.role as AppRole });
        return data.role as AppRole;
      }

      // ไม่มี fallback จากชื่ออีเมล: บทบาทต้องถูกกำหนดใน user_roles เท่านั้น
      console.log('[AuthContext] No role found for user, role = null');
      setResolvedRole(null);
      return null;
    } finally {
      if (!isSilent) {
        setRoleLoading(false);
      }
    }
  };

  const applyStudentSession = (student: StudentAuthRecord) => {
    if (!student) return;
    const mergedStudent = studentAuthService.getSavedSession()?.supportUntil
      ? student : studentAuthService.mergeStudentProfile(student);
    const studentId = mergedStudent.student_id || 'student';
    const studentEmail = mergedStudent.email || `${studentId.toLowerCase()}@student.pbac.ac.th`;
    const fullName =
      `${mergedStudent.first_name || ''} ${mergedStudent.last_name || ''}`.trim() || 'นักศึกษา';
    const studentPosition = mergedStudent.year
      ? `นักศึกษา ชั้นปีที่ ${mergedStudent.year}`
      : 'นักศึกษา';

    const studentUser = {
      id: mergedStudent.id,
      email: studentEmail,
      app_metadata: {},
      user_metadata: {
        full_name: fullName,
        first_name: mergedStudent.first_name,
        last_name: mergedStudent.last_name,
        student_id: studentId,
        avatar_url: mergedStudent.avatar_url || null,
      },
      aud: 'authenticated',
      created_at: new Date().toISOString()
    } as unknown as User;

    setUser(studentUser);
    setResolvedRole({ uid: studentUser.id, role: 'student' });
    setProfile({
      id: mergedStudent.id,
      user_id: mergedStudent.id,
      full_name: fullName,
      position: studentPosition,
      email: studentEmail,
      phone: mergedStudent.phone || null,
      avatar_url: mergedStudent.avatar_url || null,
      status: 'active',
      must_change_password: false,
    });
    setRoleLoading(false);
    setProfileLoading(false);
  };

  const forceInactiveSignOut = async (notify = true) => {
    resetEntranceAnimation();
    studentAuthService.logout();
    localStorage.removeItem('pbac_teacher_session');
    await supabase.auth.signOut().catch(() => {});
    setUser(null);
    setSession(null);
    setProfile(null);
    setResolvedRole(null);
    setRoleLoading(false);
    setProfileLoading(false);
    if (notify && Date.now() - lastInactiveToastRef.current > 2000) {
      lastInactiveToastRef.current = Date.now();
      toast.error('บัญชีนี้ถูกระงับการใช้งาน', {
        description: 'กรุณาติดต่อผู้ดูแลระบบเพื่อขอเปิดใช้งานบัญชีอีกครั้ง',
      });
    }
  };

  const loadSessionContext = async (authUser: User, isSilent = false) => {
    const loadedProfile = await fetchProfile(
      authUser.id,
      authUser.email,
      authUser.user_metadata
    );
    if (loadedProfile?.status === 'inactive') {
      await forceInactiveSignOut(stripBase(window.location.pathname) !== '/login');
      return;
    }
    await fetchUserRole(authUser.id, isSilent, authUser.email);
  };

  useEffect(() => {
    // 1. Check if student is logged in via studentAuthService first
    const saved = studentAuthService.getSavedSession();
    if (saved?.student) {
      // Never render an assisted view from a cached record until the server confirms access.
      if (!saved.supportUntil) {
        applyStudentSession(saved.student);
        setLoading(false);
      }
      // Async refresh student row from Supabase DB (plus application photo / overrides)
      studentAuthService
        .getCurrentStudent({ id: saved.student.id, user_metadata: { student_id: saved.student.student_id } })
        .catch(() => saved.supportUntil ? null : undefined)
        .then((freshStudent) => {
          if (freshStudent === undefined) return;
          if (saved.supportUntil && studentAuthService.getSavedSession()?.token !== saved.token) {
            setProfileLoading(false);
            setRoleLoading(false);
            return;
          }
          if (freshStudent) {
            studentAuthService.updateSavedStudentSession(freshStudent);
            applyStudentSession(freshStudent);
          } else {
            // Server session expired or was revoked; force a fresh login.
            studentAuthService.clearSession();
            setUser(null);
            setProfile(null);
            setResolvedRole(null);
            setRoleLoading(false);
            setProfileLoading(false);
          }
        });
    }

    // 2. Staff/teacher ต้องมี Supabase Auth session เท่านั้น
    //    ลบ session ที่ฝังอยู่ใน localStorage แบบเดิม (รวม demo_) เพื่อกันการปลอมสิทธิ์
    localStorage.removeItem('pbac_teacher_session');

    // ALWAYS register Supabase Auth listener!
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        if (session?.user) {
          setUser(session.user);
          // During an explicit sign-in, signIn() performs the status/profile/role
          // load itself so an inactive account gets the exact rejection message.
          if (signingInRef.current) return;
          const isSilent = event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED';
          setTimeout(() => {
            void loadSessionContext(session.user, isSilent);
          }, 0);
        } else if (!studentAuthService.getSavedSession()?.student) {
          setUser(null);
          setProfile(null);
          setResolvedRole(null);
          setRoleLoading(false);
          setProfileLoading(false);
        }
      }
    );

    // Initial check for Supabase session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setSession(session);
        setUser(session.user);
        await loadSessionContext(session.user, false);
      } else {
        if (!studentAuthService.getSavedSession()?.student) {
          setRoleLoading(false);
          setProfileLoading(false);
        }
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (
    email: string,
    password: string
  ): Promise<{
    error: Error | null;
    role?: AppRole | null;
    mustChangePassword?: boolean;
    accountStatus?: AccountStatus;
  }> => {
    signingInRef.current = true;
    try {
      resetEntranceAnimation();
      studentAuthService.logout();
      localStorage.removeItem('pbac_student_session');

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error: error as Error };
      }

      if (data?.user) {
        setUser(data.user);
        setSession(data.session);
        const loadedProfile = await fetchProfile(
          data.user.id,
          data.user.email,
          data.user.user_metadata
        ).catch(() => null);

        if (loadedProfile?.status === 'inactive') {
          await forceInactiveSignOut(false);
          return { error: new Error('บัญชีนี้ถูกระงับการใช้งาน') };
        }

        const userRole = await fetchUserRole(data.user.id, false, data.user.email).catch(() => null);
        return {
          error: null,
          role: userRole,
          mustChangePassword: loadedProfile?.must_change_password === true,
          accountStatus: loadedProfile?.status || 'active',
        };
      }

      return { error: new Error('ไม่พบข้อมูลผู้ใช้') };
    } catch (err: any) {
      console.error('[AuthContext] signIn error:', err);
      return { error: err instanceof Error ? err : new Error(err?.message || 'เข้าสู่ระบบไม่สำเร็จ') };
    } finally {
      signingInRef.current = false;
    }
  };

  const signInStudent = async (studentIdOrEmail: string, passwordInput: string) => {
    const res = await studentAuthService.login(studentIdOrEmail, passwordInput);
    if (res.success && res.student) {
      applyStudentSession(res.student);
      return { error: null };
    }
    return { error: new Error(res.error || 'เข้าสู่ระบบไม่สำเร็จ') };
  };

  const signOut = async () => {
    resetEntranceAnimation();
    studentAuthService.logout();
    localStorage.removeItem('pbac_teacher_session');
    await supabase.auth.signOut().catch(() => { });
    setUser(null);
    setSession(null);
    setProfile(null);
    setResolvedRole(null);
    setRoleLoading(false);
    setProfileLoading(false);
  };

  const refreshProfile = async (): Promise<Profile | null> => {
    if (!user) return null;
    return fetchProfile(user.id, user.email, user.user_metadata);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return { error: new Error('No user logged in') };

    const cleanUpdates: Partial<Profile> = {};
    if (updates.full_name !== undefined) cleanUpdates.full_name = updates.full_name?.trim() || null;
    if (updates.position !== undefined) cleanUpdates.position = updates.position?.trim() || null;
    if (updates.email !== undefined) cleanUpdates.email = updates.email?.trim() || null;
    if (updates.phone !== undefined) cleanUpdates.phone = updates.phone?.trim() || null;
    if (updates.avatar_url !== undefined) cleanUpdates.avatar_url = updates.avatar_url;

    // 1. Student profile update flow
    if (role === 'student') {
      const savedSession = studentAuthService.getSavedSession();
      const currentStudent =
        savedSession?.student || (await studentAuthService.getCurrentStudent(user));

      if (!currentStudent?.id) {
        return { error: new Error('ไม่พบข้อมูลนักศึกษาในระบบ') };
      }

      const fullName = cleanUpdates.full_name ?? profile?.full_name ?? '';
      const nameParts = fullName.trim().split(/\s+/).filter(Boolean);
      const firstName = nameParts[0] || currentStudent.first_name;
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

      const studentUpdates: {
        first_name?: string;
        last_name?: string;
        email?: string | null;
        phone?: string | null;
        avatar_url?: string | null;
      } = {};

      if (cleanUpdates.full_name !== undefined && firstName) {
        studentUpdates.first_name = firstName;
        studentUpdates.last_name = lastName;
      }
      const syntheticEmail = `${(currentStudent.student_id || '').toLowerCase()}@student.pbac.ac.th`;
      if (cleanUpdates.email !== undefined) {
        // Avoid writing synthetic fallback email into DB email if student hasn't entered one
        studentUpdates.email =
          cleanUpdates.email === syntheticEmail && !currentStudent.email ? null : cleanUpdates.email;
      }
      if (cleanUpdates.phone !== undefined) studentUpdates.phone = cleanUpdates.phone;
      if (cleanUpdates.avatar_url !== undefined) studentUpdates.avatar_url = cleanUpdates.avatar_url;

      const { error: stuErr, dbPersisted } = await studentAuthService.updateStudentProfile(
        {
          id: currentStudent.id,
          student_id: currentStudent.student_id,
          currentFirstName: currentStudent.first_name,
          currentLastName: currentStudent.last_name,
          currentEmail: currentStudent.email,
        },
        studentUpdates
      );

      if (stuErr) {
        return { error: stuErr };
      }

      if (!dbPersisted) {
        console.warn('[AuthContext] Student profile saved locally & in matching applications; enable 20261110_enable_student_updates.sql for cross-device students table writes.');
      }

      const nextProfile: Profile = {
        id: currentStudent.id,
        user_id: currentStudent.id,
        full_name:
          cleanUpdates.full_name ??
          (`${studentUpdates.first_name || currentStudent.first_name || ''} ${
            studentUpdates.last_name ?? currentStudent.last_name ?? ''
          }`.trim() || 'นักศึกษา'),
        position: profile?.position || (currentStudent.year ? `นักศึกษา ชั้นปีที่ ${currentStudent.year}` : 'นักศึกษา'),
        email: cleanUpdates.email !== undefined ? (cleanUpdates.email || syntheticEmail) : (profile?.email ?? user.email ?? syntheticEmail),
        phone: cleanUpdates.phone !== undefined ? cleanUpdates.phone : (profile?.phone ?? null),
        avatar_url:
          cleanUpdates.avatar_url !== undefined ? cleanUpdates.avatar_url : (profile?.avatar_url ?? null),
        status: profile?.status || 'active',
        must_change_password: profile?.must_change_password ?? false,
      };

      setProfile(nextProfile);
      setUser((prev) =>
        prev
          ? ({
              ...prev,
              email: nextProfile.email || prev.email,
              user_metadata: {
                ...prev.user_metadata,
                full_name: nextProfile.full_name,
                first_name: studentUpdates.first_name ?? currentStudent.first_name,
                last_name: studentUpdates.last_name ?? currentStudent.last_name,
                avatar_url: nextProfile.avatar_url,
              },
            } as User)
          : prev
      );

      window.dispatchEvent(
        new CustomEvent('student-name-updated', {
          detail: {
            name: nextProfile.full_name,
            avatar_url: nextProfile.avatar_url,
          },
        })
      );

      return { error: null };
    }

    // 2. Teacher / Admin profile update flow
    const isRealSupabaseUser = Boolean(session?.user?.id && isUuidString(user.id));

    if (isRealSupabaseUser) {
      const { data: updatedRows, error: updErr } = await supabase
        .from('profiles')
        .update({
          ...cleanUpdates,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .select('*');

      if (updErr) {
        return { error: updErr as Error };
      }

      if (!updatedRows || updatedRows.length === 0) {
        const { error: insErr } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            full_name: cleanUpdates.full_name ?? profile?.full_name ?? null,
            position: cleanUpdates.position ?? profile?.position ?? null,
            email: cleanUpdates.email ?? profile?.email ?? user.email ?? null,
            phone: cleanUpdates.phone ?? profile?.phone ?? null,
            avatar_url: cleanUpdates.avatar_url ?? profile?.avatar_url ?? null,
            status: 'active',
            must_change_password: false,
          });

        if (insErr) {
          return { error: insErr as Error };
        }
      }

      // Keep Supabase Auth user_metadata in sync too
      await supabase.auth
        .updateUser({
          data: {
            full_name: cleanUpdates.full_name ?? profile?.full_name,
            position: cleanUpdates.position ?? profile?.position,
            phone: cleanUpdates.phone ?? profile?.phone,
            avatar_url: cleanUpdates.avatar_url ?? profile?.avatar_url,
          },
        })
        .catch(() => {});
    }

    // Also sync matching teachers directory row (when present)
    const lookupEmail = profile?.email || user.email || cleanUpdates.email;
    if (lookupEmail) {
      const teacherPayload: Record<string, any> = {};
      if (cleanUpdates.full_name !== undefined && cleanUpdates.full_name) teacherPayload.name = cleanUpdates.full_name;
      if (cleanUpdates.position !== undefined) teacherPayload.position = cleanUpdates.position;
      if (cleanUpdates.phone !== undefined) teacherPayload.phone = cleanUpdates.phone;
      if (cleanUpdates.email !== undefined && cleanUpdates.email) teacherPayload.email = cleanUpdates.email;
      if (cleanUpdates.avatar_url !== undefined) teacherPayload.avatar_url = cleanUpdates.avatar_url;

      if (Object.keys(teacherPayload).length > 0) {
        try {
          await (supabase.from('teachers') as any)
            .update(teacherPayload)
            .ilike('email', lookupEmail.trim());
        } catch (teacherSyncErr) {
          console.warn('Optional teachers directory sync warning:', teacherSyncErr);
        }
      }
    }

    const targetEmail = cleanUpdates.email ?? profile?.email ?? user.email ?? null;
    const nextTeacherProfile: Profile = {
      id: profile?.id || user.id,
      user_id: user.id,
      full_name: cleanUpdates.full_name !== undefined ? cleanUpdates.full_name : (profile?.full_name ?? null),
      position: cleanUpdates.position !== undefined ? cleanUpdates.position : (profile?.position ?? null),
      email: targetEmail,
      phone: cleanUpdates.phone !== undefined ? cleanUpdates.phone : (profile?.phone ?? null),
      avatar_url: cleanUpdates.avatar_url !== undefined ? cleanUpdates.avatar_url : (profile?.avatar_url ?? null),
      status: profile?.status || 'active',
      must_change_password: profile?.must_change_password ?? false,
    };

    saveCachedTeacherProfile(lookupEmail, nextTeacherProfile);
    if (targetEmail && targetEmail !== lookupEmail) {
      saveCachedTeacherProfile(targetEmail, nextTeacherProfile);
    }
    syncSavedTeacherSession({
      full_name: nextTeacherProfile.full_name,
      position: nextTeacherProfile.position,
      email: nextTeacherProfile.email,
      phone: nextTeacherProfile.phone,
      avatar_url: nextTeacherProfile.avatar_url,
      role,
    });
    setProfile(nextTeacherProfile);

    if (isRealSupabaseUser) {
      await fetchProfile(user.id, targetEmail, {
        ...user.user_metadata,
        full_name: nextTeacherProfile.full_name,
        position: nextTeacherProfile.position,
        phone: nextTeacherProfile.phone,
        avatar_url: nextTeacherProfile.avatar_url,
      });
    }

    return { error: null };
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return { url: null, error: new Error('No user logged in') };

    // Resize/compress avatars before upload. GIF/SVG/APNG are preserved by the util.
    let uploadFile = file;
    let fileExt = extensionForMimeType(file.type, file.name);
    let contentType = file.type || 'image/jpeg';
    try {
      const optimized = await optimizeImageForUpload(file, 'profileAvatar');
      uploadFile = optimized.file;
      fileExt = optimized.extension;
      contentType = optimized.mimeType || contentType;
    } catch (err) {
      console.warn('Avatar optimisation skipped:', err);
    }

    const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const canUseAvatarsBucket =
      role !== 'student' &&
      Boolean(session?.user?.id && session.user.id === user.id && isUuidString(user.id));

    let bucketName: 'avatars' | 'applications' = 'applications';
    let objectPath = `avatars/${role === 'student' ? 'students' : 'teachers'}/${user.id}_${uniqueSuffix}.${fileExt}`;

    if (canUseAvatarsBucket) {
      // Unique immutable paths let Storage/CDN + the PWA cache avatars for a year
      // without stale overwrites or cache-busting query strings.
      const authPath = `${user.id}/avatar_${uniqueSuffix}.${fileExt}`;
      const { error: primaryErr } = await supabase.storage
        .from('avatars')
        .upload(authPath, uploadFile, {
          cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
          upsert: false,
          contentType,
        });

      if (!primaryErr) {
        bucketName = 'avatars';
        objectPath = authPath;
      } else {
        console.warn('avatars bucket upload failed, falling back to applications bucket:', primaryErr.message);
        const { error: fallbackErr } = await supabase.storage
          .from('applications')
          .upload(objectPath, uploadFile, {
            cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
            upsert: false,
            contentType,
          });
        if (fallbackErr) {
          return { url: null, error: fallbackErr as Error };
        }
      }
    } else {
      const { error: appUploadErr } = await supabase.storage
        .from('applications')
        .upload(objectPath, uploadFile, {
          cacheControl: PUBLIC_MEDIA_CACHE_CONTROL,
          upsert: false,
          contentType,
        });
      if (appUploadErr) {
        return { url: null, error: appUploadErr as Error };
      }
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(objectPath);

    const { error: saveError } = await updateProfile({ avatar_url: publicUrl });
    if (saveError) {
      return { url: null, error: saveError };
    }

    return { url: publicUrl, error: null };
  };

  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      role,
      loading,
      roleLoading,
      profileLoading,
      isAdmin,
      isTeacher,
      isStudent,
      signIn,
      signInStudent,
      signOut,
      refreshProfile,
      updateProfile,
      uploadAvatar,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
