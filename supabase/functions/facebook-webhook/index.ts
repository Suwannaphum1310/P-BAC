import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

import { canExpand, InvalidPost, newsRow, postId, readAttachments, type Post } from './album.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 })
  const secret = Deno.env.get('FACEBOOK_WEBHOOK_SECRET')
  if (!secret || req.headers.get('x-webhook-secret') !== secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const post: Post = await req.json().catch(() => { throw new InvalidPost() })
    const id = postId(post)
    if (post.message != null && typeof post.message !== 'string') throw new InvalidPost()
    // Make.com may supply the album itself, or just the original single-cover payload.
    const token = Deno.env.get('FACEBOOK_PAGE_ACCESS_TOKEN')
    if (token && !post.photos?.length) {
      post.attachments = await readAttachments(id, token)
    }
    const row = newsRow(post)
    const db = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    )
    // The existing unique index also handles concurrent Make deliveries.
    const inserted = await db.from('news').insert(row).select('id').single()
    if (!inserted.error) {
      return Response.json({ success: true, news_id: inserted.data.id, title: row.title }, { status: 201 })
    }
    if (inserted.error.code !== '23505') throw inserted.error

    const { data: old, error } = await db.from('news')
      .select('id,source,image_url').eq('facebook_post_id', id).single()
    if (error) throw error
    if (canExpand(old, row.image_url)) {
      // Never republish hidden posts or overwrite edited titles, captions or categories.
      const update = db.from('news').update({ image_url: row.image_url })
        .eq('id', old.id).eq('source', 'facebook')
      const guarded = old.image_url === null ? update.is('image_url', null) : update.eq('image_url', old.image_url)
      const saved = await guarded.select('id').single()
      if (saved.error) throw saved.error
      return Response.json({ success: true, news_id: old.id, expanded: true })
    }
    return Response.json({ success: true, news_id: old.id, skipped: true })
  } catch (error) {
    if (error instanceof InvalidPost) {
      return Response.json({ error: 'Invalid or incomplete post. Send all album URLs in photos.' }, { status: 400 })
    }
    return Response.json({ error: 'Facebook sync failed' }, { status: 502 })
  }
})
