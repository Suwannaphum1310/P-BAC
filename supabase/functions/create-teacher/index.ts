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

    const { data: callerProfile, error: callerProfileError } = await supabaseAdmin
      .from('profiles')
      .select('status')
      .eq('user_id', callerId)
      .maybeSingle()

    if (callerProfileError) {
      return json({ error: callerProfileError.message }, 500)
    }
    if (callerProfile?.status !== 'active') {
      return json({ error: 'Forbidden: admin only' }, 403)
    }

    const { data: callerRole, error: callerRoleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', callerId)
      .eq('role', 'admin')
      .limit(1)

    if (callerRoleError) {
      return json({ error: callerRoleError.message }, 500)
    }
    if (!callerRole || callerRole.length === 0) {
      return json({ error: 'Forbidden: admin only' }, 403)
    }

    const parsedBody = await req.json().catch(() => ({}))
    const body = parsedBody && typeof parsedBody === 'object' ? parsedBody : {}
    const action = cleanText(body.action || 'create').toLowerCase()

    const resolveTargetAccount = async (): Promise<TargetAccount | null> => {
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
        if (!userId && teacher.email) {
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
      let createdTeacherId: string | null = null

      try {
        // 2) Profile (trigger may already have inserted a default row), force password change.
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .upsert(
            {
              user_id: userId,
              full_name: fullName,
              email,
              phone,
              position,
              status: 'active',
              must_change_password: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          )

        if (profileError) {
          throw new Error(`บันทึกโปรไฟล์ไม่สำเร็จ: ${profileError.message}`)
        }

        // 3) Teacher role only (never student/admin from this provisioning flow).
        const { error: roleError } = await supabaseAdmin
          .from('user_roles')
          .upsert(
            { user_id: userId, role: 'teacher' },
            { onConflict: 'user_id,role' }
          )

        if (roleError) {
          throw new Error(`กำหนดบทบาทอาจารย์ไม่สำเร็จ: ${roleError.message}`)
        }

        // 4) Link or insert the teacher directory row.
        let savedTeacher: Record<string, unknown> | null = null
        if (existingTeacher?.id) {
          const { data: updatedTeacher, error: teacherError } = await supabaseAdmin
            .from('teachers')
            .update({
              user_id: userId,
              name: fullName,
              email,
              phone,
              position,
              department_id: departmentId,
              employee_code: employeeCode,
              status: 'active',
              is_active: true,
            })
            .eq('id', String(existingTeacher.id))
            .select('*')
            .single()

          if (teacherError || !updatedTeacher) {
            throw new Error(`อัปเดตข้อมูลอาจารย์ไม่สำเร็จ: ${teacherError?.message || 'unknown error'}`)
          }
          savedTeacher = updatedTeacher as Record<string, unknown>
        } else {
          const { data: insertedTeacher, error: teacherError } = await supabaseAdmin
            .from('teachers')
            .insert({
              user_id: userId,
              name: fullName,
              email,
              phone,
              position,
              department_id: departmentId,
              employee_code: employeeCode,
              status: 'active',
              is_active: true,
            })
            .select('*')
            .single()

          if (teacherError || !insertedTeacher) {
            throw new Error(`บันทึกข้อมูลอาจารย์ไม่สำเร็จ: ${teacherError?.message || 'unknown error'}`)
          }
          savedTeacher = insertedTeacher as Record<string, unknown>
          createdTeacherId = String(insertedTeacher.id)
        }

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
      } catch (provisionError) {
        // Compensating rollback ONLY for the brand-new auth user created above
        // when provisioning fails before the account is ever usable.
        if (createdTeacherId) {
          await supabaseAdmin.from('teachers').delete().eq('id', createdTeacherId)
        }
        await supabaseAdmin.from('user_roles').delete().eq('user_id', userId)
        await supabaseAdmin.from('profiles').delete().eq('user_id', userId)
        await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {})

        const message = provisionError instanceof Error
          ? provisionError.message
          : 'ไม่สามารถสร้างบัญชีอาจารย์ได้'
        console.error('[create-teacher] provisioning failed:', message)
        return json({ error: message }, 500)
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

      const { data: targetProfile, error: targetProfileError } = await supabaseAdmin
        .from('profiles')
        .select('status')
        .eq('user_id', target.userId)
        .maybeSingle()
      if (targetProfileError) {
        return json({ error: targetProfileError.message }, 500)
      }
      if (!targetProfile) {
        return json({ error: 'ไม่พบโปรไฟล์ผู้ใช้' }, 404)
      }

      const previousStatus = targetProfile.status || 'active'
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('user_id', target.userId)

      if (profileError) {
        return json({ error: profileError.message }, 400)
      }

      const teacherId = cleanText(body.teacher_id ?? body.teacherId) || (target.teacher?.id ? String(target.teacher.id) : '')
      let teacherQuery = supabaseAdmin.from('teachers').update({ status })
      teacherQuery = teacherId
        ? teacherQuery.eq('id', teacherId)
        : teacherQuery.eq('user_id', target.userId)

      const { error: teacherError } = await teacherQuery
      if (teacherError) {
        // Keep profile status consistent if the teacher row update fails.
        await supabaseAdmin
          .from('profiles')
          .update({ status: previousStatus, updated_at: new Date().toISOString() })
          .eq('user_id', target.userId)
        return json({ error: teacherError.message }, 400)
      }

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
      if (providedPassword && providedPassword.length < 6) {
        return json({ error: 'รหัสผ่านชั่วคราวต้องมีอย่างน้อย 6 ตัวอักษร' }, 400)
      }
      const tempPassword = providedPassword || generateTempPassword()

      const target = await resolveTargetAccount()
      if (!target?.userId) {
        return json({ error: 'ไม่พบบัญชีผู้ใช้ของอาจารย์ท่านนี้' }, 404)
      }

      const { data: updatedAuth, error: authError } = await supabaseAdmin.auth.admin.updateUserById(
        target.userId,
        { password: tempPassword }
      )
      if (authError) {
        return json({ error: mapAuthCreateError(authError.message) }, 400)
      }

      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .update({ must_change_password: true, updated_at: new Date().toISOString() })
        .eq('user_id', target.userId)

      if (profileError) {
        return json({ error: `เปลี่ยนรหัสผ่านแล้วแต่ไม่สามารถอัปเดตสถานะบังคับเปลี่ยนรหัสผ่านได้: ${profileError.message}` }, 500)
      }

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
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})
