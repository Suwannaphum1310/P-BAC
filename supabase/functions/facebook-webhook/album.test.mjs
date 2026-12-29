// Run with Node 24 from the repository root. All network responses are fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import { album, canExpand, newsRow, readAttachments } from './album.ts'
import { parseNewsMedia } from '../../../src/utils/mediaUtils.ts'

const urls = [1, 2, 3].map(n => 'https://example.org/' + n + '.jpg')
const photo = src => ({ media: { image: { src } } })
const post = { post_id: '123_456', full_picture: urls[0] }

test('legacy cover and text-only posts', () => {
  assert.equal(newsRow(post).image_url, urls[0])
  assert.equal(newsRow({ post_id: '123', message: 'text' }).image_url, null)
})
test('ordered photo-only album works with the shared portal renderer', () => {
  const row = newsRow({ ...post, photos: [...urls, urls[0]] })
  assert.deepEqual(parseNewsMedia(row.image_url).gallery, urls)
  assert.ok(row.title)
  assert.ok(canExpand({ source: 'facebook', image_url: urls[0] }, row.image_url))
  assert.ok(!canExpand(row, row.image_url))
  assert.ok(!canExpand(row, urls[0]))
  assert.ok(!canExpand({ source: 'manual', image_url: null }, row.image_url))
})
test('nested and top-level paging preserve order without duplicating cover', async () => {
  const pages = [
    { data: [{ ...photo(urls[2]), subattachments: { data: [photo(urls[0])],
      paging: { next: 'https://graph.facebook.com/456/subattachments?after=one' } } }],
      paging: { next: 'unused', cursors: { after: 'two' } } },
    { data: [photo(urls[1])] }, { data: [photo(urls[2])] },
  ]
  const attachments = await readAttachments(post.post_id, 'fixture', async url => {
    assert.equal(new URL(url).origin, 'https://graph.facebook.com')
    return Response.json(pages.shift())
  })
  assert.deepEqual(album({ ...post, attachments }), urls)
})
test('incomplete or unsafe payloads fail before insert', async () => {
  assert.throws(() => album({ ...post, attachments: { data: [], paging: { next: 'more' } } }))
  assert.throws(() => newsRow({ ...post, photos: ['javascript:void(0)'] }))
  assert.throws(() => newsRow({ ...post, permalink_url: 'https://example.org' }))
  await assert.rejects(readAttachments('123', 'fixture', async () => new Response(null, { status: 403 })))
})
