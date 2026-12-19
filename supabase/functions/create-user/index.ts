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

const normalizeEmail = (value: string) => String(value || '').trim().toLowerCase()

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

    // ตรวจผู้เรียกด้วย token ของผู้ใช้ (ไม่ใช้ anon key เปล่า ๆ)
    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData?.user) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    // อนุญาตเฉพาะ admin ที่ยังใช้งานอยู่ (status = 'active') และมีแถวใน user_roles
    const { data: callerProfile, error: callerProfileError } = await supabaseAdmin
      .from('profiles')
      .select('status')
      .eq('user_id', userData.user.id)
      .maybeSingle()

    if (callerProfileError) {
      return json({ error: callerProfileError.message }, 500)
    }
    if (callerProfile?.status !== 'active') {
      return json({ error: 'Forbidden: admin only' }, 403)
    }

    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.user.id)
      .maybeSingle()

    if (roleError) {
      return json({ error: roleError.message }, 500)
    }
    if (roleRow?.role !== 'admin') {
      return json({ error: 'Forbidden: admin only' }, 403)
    }

    const body = await req.json().catch(() => ({}))
    const action = body.action || 'create'

    const resolveUser = async (): Promise<{ id: string; email?: string } | null> => {
      if (body.userId) {
        const { data, error } = await supabaseAdmin.auth.admin.getUserById(String(body.userId))
        if (error || !data?.user) return null
        return { id: data.user.id, email: data.user.email }
      }
      const email = normalizeEmail(body.email)
      if (!email) return null

      // ค้นหาผ่าน profiles ก่อน แล้วค่อยไล่ดู auth users
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('user_id')
        .ilike('email', email)
        .maybeSingle()
      if (profile?.user_id) {
        return { id: profile.user_id, email }
      }

      let page = 1
      for (;;) {
        const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 })
        if (error) return null
        const found = data.users.find((u) => normalizeEmail(u.email || '') === email)
        if (found) return { id: found.id, email: found.email }
        if (data.users.length < 200) break
        page += 1
      }
      return null
    }

    if (action === 'create') {
      const email = normalizeEmail(body.email)
      const password = String(body.password || '')
      const fullName = String(body.fullName || '').trim() || email.split('@')[0]
      const staffRole = body.role === 'admin' ? 'admin' : 'teacher'

      if (!email || !password) {
        return json({ error: 'Email and password are required' }, 400)
      }
      if (password.length < 6) {
        return json({ error: 'Password must be at least 6 characters' }, 400)
      }

      let authUser = null as { id: string; email?: string } | null
      let createErrorMessage = ''

      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      })

      if (error) {
        createErrorMessage = error.message
      } else if (data.user?.id) {
        authUser = { id: data.user.id, email: data.user.email }
      }

      // ถ้ามีบัญชีอยู่แล้ว ให้ถือเป็นการอัปเดตรหัสผ่านและบทบาท
      if (!authUser) {
        const existing = await resolveUser()
        if (!existing) {
          return json({ error: createErrorMessage || 'Failed to create auth user' }, 400)
        }
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        })
        if (updateError) {
          return json({ error: updateError.message }, 400)
        }
        authUser = existing
      }

      const userId = authUser.id

      // สร้าง/อัปเดตโปรไฟล์พื้นฐาน
      await supabaseAdmin.from('profiles').upsert(
        {
          user_id: userId,
          email,
          full_name: fullName,
        },
        { onConflict: 'user_id' }
      )

      // กำหนดบทบาทเดียว (ลบ role อื่นที่ไม่ต้องการ)
      await supabaseAdmin.from('user_roles').delete().eq('user_id', userId)
      const { error: assignError } = await supabaseAdmin
        .from('user_roles')
        .insert({ user_id: userId, role: staffRole })

      if (assignError) return json({ error: assignError.message }, 400)

      return json({ success: true, user: { id: userId, email }, role: staffRole })
    }

    const target = await resolveUser()

    if (action === 'set_password') {
      const password = String(body.password || '')
      if (password.length < 6) {
        return json({ error: 'Password must be at least 6 characters' }, 400)
      }
      if (!target) return json({ error: 'User not found' }, 404)

      const { data, error } = await supabaseAdmin.auth.admin.updateUserById(target.id, { password })
      if (error) return json({ error: error.message }, 400)
      return json({ success: true, user: data.user })
    }

    if (action === 'assign_role') {
      const staffRole = body.role === 'admin' ? 'admin' : 'teacher'
      if (!target) return json({ error: 'User not found' }, 404)

      await supabaseAdmin.from('user_roles').delete().eq('user_id', target.id)
      const { error } = await supabaseAdmin
        .from('user_roles')
        .insert({ user_id: target.id, role: staffRole })
      if (error) return json({ error: error.message }, 400)
      return json({ success: true, role: staffRole })
    }

    if (action === 'delete') {
      // Hard delete is disabled for account management. Teacher/account
      // suspension must use create-teacher action "set_status" (soft delete).
      return json(
        { error: 'Hard delete is disabled. Use create-teacher action "set_status" to suspend an account.' },
        410
      )
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})
