import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const cleanText = (value: unknown) => String(value ?? '').trim()
const normalizeEmail = (value: unknown) => cleanText(value).toLowerCase()
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

const generateTempPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnpqrstuvwxyz'
  const digits = '23456789'
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  let digitsPart = ''
  let lettersPart = ''
  for (let i = 0; i < 4; i += 1) {
    digitsPart += digits[bytes[i] % digits.length]
    const alphabet = i % 2 === 0 ? lower : upper
    lettersPart += alphabet[bytes[i + 4] % alphabet.length]
  }
  return `Pbac${digitsPart}${lettersPart}`
}

const mapAuthCreateError = (message?: string) => {
  const raw = cleanText(message)
  const lower = raw.toLowerCase()
  if (
    lower.includes('already') ||
    lower.includes('exists') ||
    lower.includes('registered')
  ) {
    return 'อีเมลนี้มีบัญชีผู้ใช้อยู่แล้ว'
  }
  if (lower.includes('password')) {
    return 'รหัสผ่านไม่ผ่านเงื่อนไขของระบบ (อย่างน้อย 6 ตัวอักษร)'
  }
  if (lower.includes('email')) {
    return 'รูปแบบอีเมลไม่ถูกต้อง'
  }
  return raw || 'ไม่สามารถสร้างบัญชีผู้ใช้ได้'
}

type TargetAccount = {
  userId: string | null
  email: string | null
  teacher: Record<string, unknown> | null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: 'Server is not configured' }, 500)
    }

    // Verify the caller from their own JWT (never trust anon key alone).
    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData?.user) {
      return json({ error: 'Unauthorized' }, 401)
    }

    // Service role client is used ONLY after the caller is verified below.
    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const callerId = userData.user.id

    const { data: access, error: accessError } = await supabaseUser.rpc('staff_portal_access')
    const owner = access?.level === 'super_admin' && access.role === 'admin'
    const personnel = access?.level === 'admin' && access.role === 'teacher' &&
      Array.isArray(access.duties) && access.duties.includes('personnel')
    if (accessError || access?.user_id !== callerId || (!owner && !personnel)) {
      return json({ error: 'Forbidden' }, 403)
    }

    const parsedBody = await req.json().catch(() => ({}))
    const body = parsedBody && typeof parsedBody === 'object' ? parsedBody : {}
    const action = cleanText(body.action || 'create').toLowerCase()

    if (!owner && (
      !['create', 'reset_password', 'set_status'].includes(action) ||
      (action === 'set_status' && body.status !== 'inactive') ||
      (action === 'create' && (body.teacher_id || body.teacherId)) ||
      body.role || body.level || body.duties || body.user_id || body.userId
    )) return json({ error: 'Forbidden' }, 403)

    const manage = (op: string, target: string, teacher: string | null, details = {}) =>
      supabaseAdmin.rpc('manage_teacher_account', {
        caller: callerId, op, target_user: target, teacher_id: teacher, details,
      })
    const resolveTargetAccount = async (): Promise<TargetAccount | null> => {
      // Delegates must identify the exact linked teacher, never resolve a privileged user by email.
      if (!owner && !isUuid(cleanText(body.teacher_id))) return null
      const teacherId = cleanText(body.teacher_id ?? body.teacherId)
      if (teacherId) {
        if (!isUuid(teacherId)) return null
        const { data: teacher } = await supabaseAdmin
          .from('teachers')
          .select('*')
          .eq('id', teacherId)
          .maybeSingle()
        if (!teacher) return null

        let userId = (teacher.user_id as string | null) || null
        if (owner && !userId && teacher.email) {
          const { data: profile } = await supabaseAdmin
            .from('profiles')
            .select('user_id, email')
            .ilike('email', normalizeEmail(teacher.email))
            .maybeSingle()
          if (profile?.user_id) userId = profile.user_id as string
        }

        return {
          userId,
          email: (teacher.email as string | null) || null,
          teacher: teacher as Record<string, unknown>,
        }
      }

      const userIdRaw = cleanText(body.user_id ?? body.userId)
      if (userIdRaw) {
        if (!isUuid(userIdRaw)) return null
        const [{ data: profile }, { data: teacher }] = await Promise.all([
          supabaseAdmin
            .from('profiles')
            .select('user_id, email')
            .eq('user_id', userIdRaw)
            .maybeSingle(),
          supabaseAdmin
            .from('teachers')
            .select('*')
            .eq('user_id', userIdRaw)
            .maybeSingle(),
        ])
        if (!profile && !teacher) return null
        return {
          userId: userIdRaw,
          email: (profile?.email as string | null) || (teacher?.email as string | null) || null,
          teacher: (teacher as Record<string, unknown> | null) || null,
        }
      }

      const email = normalizeEmail(body.email)
      if (!email) return null
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('user_id, email')
        .ilike('email', email)
        .maybeSingle()
      if (!profile?.user_id) return null

      const { data: teacher } = await supabaseAdmin
        .from('teachers')
        .select('*')
        .eq('user_id', profile.user_id)
        .maybeSingle()

      return {
        userId: profile.user_id as string,
        email: (profile.email as string | null) || email,
        teacher: (teacher as Record<string, unknown> | null) || null,
      }
    }

    if (action === 'create') {
      const fullName = cleanText(body.full_name ?? body.fullName)
      const email = normalizeEmail(body.email)
      const rawPassword = body.temp_password ?? body.tempPassword ?? body.password
      const providedPassword = rawPassword === undefined || rawPassword === null
        ? ''
        : String(rawPassword).trim()

      const departmentIdRaw = cleanText(body.department_id ?? body.departmentId)
      const employeeCodeRaw = cleanText(body.employee_code ?? body.employeeCode)
      const employeeCode = employeeCodeRaw || null
      const position = cleanText(body.position) || 'อาจารย์ผู้สอน'
      const phone = cleanText(body.phone) || null

      if (!fullName) {
        return json({ error: 'กรุณากรอกชื่อ-นามสกุลอาจารย์' }, 400)
      }
      if (!isValidEmail(email)) {
        return json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' }, 400)
      }
      if (!owner && providedPassword && providedPassword.length < 12) return json({ error: 'รหัสชั่วคราวต้องมีอย่างน้อย 12 ตัวอักษร' }, 400)
      if (providedPassword && providedPassword.length < 6) {
        return json({ error: 'รหัสผ่านชั่วคราวต้องมีอย่างน้อย 6 ตัวอักษร' }, 400)
      }
      const tempPassword = providedPassword || generateTempPassword()

      let departmentId: string | null = null
      if (departmentIdRaw) {
        if (!isUuid(departmentIdRaw)) {
          return json({ error: 'รหัสสาขาวิชาไม่ถูกต้อง' }, 400)
        }
        const { data: department } = await supabaseAdmin
          .from('departments')
          .select('id')
          .eq('id', departmentIdRaw)
          .maybeSingle()
        if (!department) {
          return json({ error: 'ไม่พบสาขาวิชาที่เลือก' }, 400)
        }
        departmentId = departmentIdRaw
      }

      let existingTeacher: Record<string, unknown> | null = null
      const teacherIdRaw = cleanText(body.teacher_id ?? body.teacherId)
      if (teacherIdRaw) {
        if (!isUuid(teacherIdRaw)) {
          return json({ error: 'รหัสอาจารย์ไม่ถูกต้อง' }, 400)
        }
        const { data: teacher } = await supabaseAdmin
          .from('teachers')
          .select('*')
          .eq('id', teacherIdRaw)
          .maybeSingle()
        if (!teacher) {
          return json({ error: 'ไม่พบข้อมูลอาจารย์เดิม' }, 404)
        }
        if (teacher.user_id) {
          return json({ error: 'อาจารย์ท่านนี้มีบัญชีเข้าสู่ระบบอยู่แล้ว' }, 409)
        }
        existingTeacher = teacher as Record<string, unknown>
      }

      if (employeeCode) {
        const { data: duplicateRows, error: duplicateError } = await supabaseAdmin
          .from('teachers')
          .select('id')
          .ilike('employee_code', employeeCode)
          .limit(5)
        if (duplicateError) {
          return json({ error: duplicateError.message }, 500)
        }
        const duplicate = (duplicateRows || []).find(
          (row) => String(row.id) !== String(existingTeacher?.id || '')
        )
        if (duplicate) {
          return json({ error: `รหัสพนักงาน ${employeeCode} ถูกใช้งานแล้ว` }, 409)
        }
      }

      // 1) Create the Supabase Auth user (email pre-confirmed by admin).
      const { data: createdAuth, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          must_change_password: true,
        },
      })

      if (createAuthError || !createdAuth?.user?.id) {
        return json({ error: mapAuthCreateError(createAuthError?.message) }, 400)
      }

      const userId = createdAuth.user.id
      try {
        const { data: result, error } = await manage(body.source === 'excel' ? 'import' : 'create',
          userId, teacherIdRaw || null, {
            name: fullName, email, phone, position, department_id: departmentId, employee_code: employeeCode,
          })
        if (error || !result?.teacher) {
          // Only compensate a confirmed transaction failure. A lost response may mean it committed.
          if (error && /^[A-Z0-9]{5}$/.test(error.code)) {
            const removed = await supabaseAdmin.auth.admin.deleteUser(userId)
            if (removed.error) throw new Error('cleanup')
            return json({ error: 'เพิ่มบัญชีไม่ได้ โปรดตรวจสิทธิ์และรหัสบุคลากร' }, 409)
          }
          throw new Error('unconfirmed')
        }
        const savedTeacher = result.teacher

        return json({
          success: true,
          user: { id: userId, email },
          profile: {
            user_id: userId,
            full_name: fullName,
            email,
            status: 'active',
            must_change_password: true,
          },
          teacher: savedTeacher,
          role: 'teacher',
          email,
          temp_password: tempPassword,
          password: tempPassword,
        })
      } catch {
        return json({ error: 'ยังไม่ยืนยันผล โปรดให้ผู้ดูแลตรวจสอบบัญชีก่อนลองอีกครั้ง' }, 500)
      }
    }

    if (action === 'set_status') {
      const status = cleanText(body.status).toLowerCase()
      if (status !== 'active' && status !== 'inactive') {
        return json({ error: 'สถานะต้องเป็น active หรือ inactive เท่านั้น' }, 400)
      }

      const target = await resolveTargetAccount()
      if (!target?.userId) {
        return json({ error: 'ไม่พบบัญชีผู้ใช้ของอาจารย์ท่านนี้' }, 404)
      }
      if (target.userId === callerId && status === 'inactive') {
        return json({ error: 'ไม่สามารถระงับบัญชีของตนเองได้' }, 400)
      }

      const { error } = await manage(status === 'inactive' ? 'suspend' : 'activate',
        target.userId, target.teacher ? String(target.teacher.id) : null)
      if (error) return json({ error: 'ไม่สามารถเปลี่ยนสถานะบัญชีนี้ได้' }, 403)

      return json({
        success: true,
        user_id: target.userId,
        status,
        message: status === 'inactive' ? 'ระงับการใช้งานบัญชีแล้ว' : 'เปิดใช้งานบัญชีแล้ว',
      })
    }

    if (action === 'reset_password') {
      const rawPassword = body.temp_password ?? body.tempPassword ?? body.password
      const providedPassword = rawPassword === undefined || rawPassword === null
        ? ''
        : String(rawPassword).trim()
      if (!owner && providedPassword && providedPassword.length < 12) return json({ error: 'รหัสชั่วคราวต้องมีอย่างน้อย 12 ตัวอักษร' }, 400)
      if (providedPassword && providedPassword.length < 6) {
        return json({ error: 'รหัสผ่านชั่วคราวต้องมีอย่างน้อย 6 ตัวอักษร' }, 400)
      }
      const tempPassword = providedPassword || generateTempPassword()

      const target = await resolveTargetAccount()
      if (!target?.userId) {
        return json({ error: 'ไม่พบบัญชีผู้ใช้ของอาจารย์ท่านนี้' }, 404)
      }

      const { data: reservation, error } = await manage('reset_password', target.userId,
        target.teacher ? String(target.teacher.id) : null)
      if (error || !reservation?.event) return json({ error: 'ไม่สามารถรีเซ็ตบัญชีนี้ได้' }, 403)

      const { data: updatedAuth, error: authError } = await supabaseAdmin.auth.admin.updateUserById(
        target.userId, { password: tempPassword }
      )
      // Leave uncertain results pending so no second reset or promotion can race this call.
      if (authError ? !authError.status || authError.status >= 500 || authError.status === 0 : updatedAuth?.user?.id !== target.userId) {
        return json({ error: 'ยังไม่ยืนยันผล โปรดให้ผู้ดูแลตรวจสอบประวัติก่อนลองอีกครั้ง' }, 503)
      }
      const { error: finishError } = await supabaseAdmin.rpc('finish_teacher_reset', {
        ticket: reservation.event, caller: callerId, success: !authError,
      })
      if (finishError) return json({ error: 'โปรดให้ผู้ดูแลตรวจสอบประวัติการรีเซ็ตก่อนลองอีกครั้ง' }, 500)
      if (authError) return json({ error: mapAuthCreateError(authError.message) }, 400)

      return json({
        success: true,
        user_id: target.userId,
        email: target.email || updatedAuth.user?.email || null,
        temp_password: tempPassword,
        password: tempPassword,
        must_change_password: true,
      })
    }

    if (action === 'set_role') {
      const role = cleanText(body.role).toLowerCase()
      if (role !== 'admin' && role !== 'teacher') {
        return json({ error: 'บทบาทต้องเป็น admin หรือ teacher เท่านั้น' }, 400)
      }

      const target = await resolveTargetAccount()
      if (!target?.userId) {
        return json({ error: 'ไม่พบบัญชีผู้ใช้ของอาจารย์ท่านนี้' }, 404)
      }
      if (target.userId === callerId && role !== 'admin') {
        return json({ error: 'ไม่สามารถลดสิทธิ์ผู้ดูแลระบบของตนเองได้' }, 400)
      }

      const { error: clearError } = await supabaseAdmin
        .from('user_roles')
        .delete()
        .eq('user_id', target.userId)
      if (clearError) {
        return json({ error: clearError.message }, 400)
      }

      const { error: insertError } = await supabaseAdmin
        .from('user_roles')
        .insert({ user_id: target.userId, role })
      if (insertError) {
        return json({ error: insertError.message }, 400)
      }

      return json({ success: true, user_id: target.userId, role })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch {
    return json({ error: 'ยังไม่ยืนยันผล โปรดตรวจสอบประวัติก่อนลองอีกครั้ง' }, 500)
  }
})
