import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret',
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Verify webhook secret to prevent unauthorized access
    const webhookSecret = Deno.env.get('FACEBOOK_WEBHOOK_SECRET')
    const requestSecret = req.headers.get('x-webhook-secret')

    if (webhookSecret && requestSecret !== webhookSecret) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid webhook secret' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const body = await req.json()

    // Expected payload from Make.com scenario:
    // {
    //   "post_id": "123456789",         — Facebook post ID
    //   "message": "ข้อความโพสต์...",     — Post text content
    //   "created_time": "2026-...",      — ISO timestamp
    //   "full_picture": "https://...",   — Post image URL (if any)
    //   "permalink_url": "https://..."   — Direct link to Facebook post
    // }

    const {
      post_id,
      message,
      created_time,
      full_picture,
      permalink_url,
    } = body

    if (!post_id || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: post_id and message' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    )

    // Check if this post has already been synced (prevent duplicates)
    const { data: existing } = await supabaseAdmin
      .from('news')
      .select('id')
      .eq('facebook_post_id', post_id)
      .maybeSingle()

    if (existing) {
      return new Response(
        JSON.stringify({ 
          message: 'Post already synced', 
          news_id: existing.id,
          skipped: true 
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse the message: first line becomes the title, rest is content
    const lines = message.trim().split('\n')
    const title = lines[0].substring(0, 200) // First line as title (max 200 chars)
    const content = message // Full message as content

    // Build the Facebook embed code for rich display
    const facebookEmbed = permalink_url
      ? `<iframe src="https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(permalink_url)}&show_text=true&width=500" width="500" height="600" style="border:none;overflow:hidden;width:100%;max-width:500px;" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>`
      : null

    // Insert the news item
    const { data: newsItem, error } = await supabaseAdmin
      .from('news')
      .insert([{
        title,
        content,
        image_url: full_picture || null,
        facebook_embed: facebookEmbed,
        facebook_post_id: post_id,
        facebook_post_url: permalink_url || null,
        source: 'facebook',
        category: 'Facebook',
        is_published: true,
        created_at: created_time || new Date().toISOString(),
      }])
      .select()
      .single()

    if (error) {
      // If it's a unique constraint violation, treat it as duplicate
      if (error.code === '23505') {
        return new Response(
          JSON.stringify({ message: 'Post already synced (duplicate)', skipped: true }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      throw error
    }

    // Optionally trigger notification for new Facebook post
    // (Using the same notification function as manual news)
    try {
      const { notifyNewAnnouncement } = await import('./notifications.ts').catch(() => ({ notifyNewAnnouncement: null }))
      // Notification is fire-and-forget, don't block the response
    } catch {
      // Notifications are optional
    }

    return new Response(
      JSON.stringify({
        success: true,
        news_id: newsItem.id,
        title: newsItem.title,
        message: 'Facebook post synced successfully',
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Facebook webhook error:', message)
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
