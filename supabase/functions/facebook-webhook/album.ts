type Attachment = {
  media?: { image?: { src?: string } }
  subattachments?: Group | Attachment[]
}
type Group = { data: Attachment[], paging?: { next?: string } }
export type Post = {
  post_id: string
  message?: string
  created_time?: string
  full_picture?: string
  permalink_url?: string
  photos?: string[]
  attachments?: Group | Attachment[]
}

export class InvalidPost extends Error {}

function mediaUrl(raw: string) {
  if (typeof raw !== 'string' || !URL.canParse(raw)) throw new InvalidPost()
  const u = new URL(raw)
  if (u.protocol !== 'https:' || u.username || u.password ||
      [...u.searchParams.keys()].some(k => /^(access_token|appsecret_proof|client_secret)$/i.test(k))) {
    throw new InvalidPost()
  }
  return u.href
}

export function postId(post: Post) {
  if (typeof post?.post_id !== 'string' || !/^\d+(?:_\d+)?$/.test(post.post_id)) throw new InvalidPost()
  return post.post_id
}

export function album(post: Post) {
  const photos = new Set<string>()
  function collect(group: Group | Attachment[], depth = 0) {
    if (depth > 4 || (!Array.isArray(group) && group?.paging?.next)) throw new InvalidPost()
    const items = Array.isArray(group) ? group : group?.data
    if (!Array.isArray(items)) throw new InvalidPost()
    for (const item of items) {
      if (!item) throw new InvalidPost()
      const children = item.subattachments
      if (children && (Array.isArray(children) ? children.length : children.data?.length || children.paging?.next)) {
        collect(children, depth + 1)
      } else if (item.media?.image?.src) photos.add(mediaUrl(item.media.image.src))
    }
  }
  if (post.photos != null && !Array.isArray(post.photos)) throw new InvalidPost()
  for (const photo of post.photos ?? []) photos.add(mediaUrl(photo))
  if (!photos.size && post.attachments) collect(post.attachments)
  if (!photos.size && post.full_picture) photos.add(mediaUrl(post.full_picture))
  return [...photos]
}

// Never follow a supplied paging URL or store it in news. Only use Graph's cursor.
export async function readAttachments(id: string, token: string, request = fetch) {
  const url = new URL('https://graph.facebook.com/v27.0/' + postId({ post_id: id }) + '/attachments')
  url.searchParams.set('fields', 'media,subattachments.limit(100){media}')
  url.searchParams.set('limit', '100')
  const data: Attachment[] = []
  const seen = new Set<string>()
  const signal = AbortSignal.timeout(15000)
  for (;;) {
    const response = await request(url.href, {
      headers: { Authorization: 'Bearer ' + token }, redirect: 'error', signal,
    })
    if (!response.ok) throw new Error('Graph request failed')
    const page = await response.json()
    if (!Array.isArray(page.data)) throw new Error('Missing attachments')
    for (const item of page.data) {
      const children = item.subattachments
      // Nested albums may have their own cursor independent of the post.
      while (children?.paging?.next) {
        const next = new URL(children.paging.next)
        if (next.origin !== url.origin || next.username || next.password ||
            !/^\/(?:v\d+\.\d+\/)?[\d_]+\/(?:subattachments|attachments)$/.test(next.pathname)) {
          throw new InvalidPost()
        }
        next.searchParams.delete('access_token')
        next.searchParams.delete('appsecret_proof')
        if (seen.has(next.href) || seen.size >= 49) throw new Error('Incomplete album')
        seen.add(next.href)
        const more = await request(next.href, {
          headers: { Authorization: 'Bearer ' + token }, redirect: 'error', signal,
        })
        if (!more.ok) throw new Error('Album request failed')
        const part = await more.json()
        if (!Array.isArray(part.data)) throw new Error('Missing photos')
        children.data.push(...part.data)
        children.paging = part.paging
      }
      data.push(item)
    }
    if (!page.paging?.next) return data
    const cursor = page.paging.cursors?.after
    if (!cursor || seen.has(cursor) || seen.size >= 49) throw new Error('Incomplete attachments')
    seen.add(cursor)
    url.searchParams.set('after', cursor)
  }
}

export function newsRow(post: Post) {
  const id = postId(post)
  const photos = album(post)
  const content = post.message?.trim() || ''
  if (!photos.length && !content) throw new InvalidPost()
  const link = post.permalink_url ? mediaUrl(post.permalink_url) : null
  if (link && !/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/.test(new URL(link).hostname)) throw new InvalidPost()
  if (post.created_time && !Number.isFinite(Date.parse(post.created_time))) throw new InvalidPost()
  return {
    title: content.split(/\r?\n/)[0].slice(0, 200) || 'ภาพกิจกรรมจาก Facebook P-BAC',
    content,
    image_url: photos.length > 1 ? JSON.stringify(photos) : photos[0] ?? null,
    facebook_embed: link
      ? `<iframe src="https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(link)}&amp;show_text=true&amp;width=500" width="500" height="600" style="border:none;width:100%;max-width:500px" loading="lazy" allowfullscreen></iframe>`
      : null,
    facebook_post_id: id,
    facebook_post_url: link,
    source: 'facebook',
    category: 'Facebook',
    is_published: true,
    created_at: post.created_time || new Date().toISOString(),
  }
}

export function canExpand(existing: { source: string, image_url: string | null }, next: string | null) {
  if (existing.source !== 'facebook' || !next?.startsWith('[')) return false
  const old = existing.image_url?.trim()
  if (old?.startsWith('{')) return false
  const count = old?.startsWith('[') ? JSON.parse(old).length : old ? 1 : 0
  return JSON.parse(next).length > count
}
