import type { IncomingMessage, ServerResponse } from 'node:http'
import { randomBytes, randomUUID } from 'node:crypto'
import { createClient, type SanityClient } from '@sanity/client'
import { z } from 'zod'
import { letterSchema } from '../src/lib/model'
import { cookieValue, equal, makeSession, sign, validSession } from './security'

const projection = `{
  _id, _updatedAt, title, recipient, sender, relationship, theme, intro, apology,
  promises, closing, question, status, shareToken,
  "memories": coalesce(memories[]{"url": coalesce(image.asset->url, url, ""), caption, "assetRef": coalesce(image.asset._ref, "")}, []),
  "musicUrl": coalesce(music.asset->url, musicUrl, ""), "musicAssetRef": coalesce(music.asset._ref, "")
}`
const tokenPattern = /^[a-f0-9]{48}$/
const idPattern = /^dearly\.[a-f0-9-]{36}$/
class HttpError extends Error { constructor(public status: number, message: string) { super(message) } }
let privacyCheck: { project: string; expires: number } | undefined
function missingConfiguration() {
  const e = process.env
  return [
    !e.SANITY_PROJECT_ID && 'SANITY_PROJECT_ID',
    !e.SANITY_DATASET && 'SANITY_DATASET',
    !e.SANITY_API_TOKEN && 'SANITY_API_TOKEN',
    e.SANITY_PRIVATE_DATASET_CONFIRMED !== 'true' && 'SANITY_PRIVATE_DATASET_CONFIRMED (must be true)',
    (e.ADMIN_PASSWORD?.length || 0) < 8 && 'ADMIN_PASSWORD (at least 8 characters)',
    (e.SESSION_SECRET?.length || 0) < 32 && 'SESSION_SECRET (at least 32 characters)',
    !e.APP_ORIGIN && 'APP_ORIGIN',
  ].filter((v): v is string => typeof v === 'string')
}
function configuration() { return missingConfiguration().length === 0 }
async function client(): Promise<SanityClient> {
  if (!configuration()) throw new HttpError(503, 'Sanity is not connected yet. Follow the setup guide in README.md; your local drafts are still available.')
  const c = createClient({ projectId: process.env.SANITY_PROJECT_ID!, dataset: process.env.SANITY_DATASET!, token: process.env.SANITY_API_TOKEN!, apiVersion: '2025-02-19', useCdn: false, perspective: 'published' })
  const key = `${process.env.SANITY_PROJECT_ID}/${process.env.SANITY_DATASET}`
  if (privacyCheck?.project !== key || privacyCheck.expires < Date.now()) {
    const datasets = await c.datasets.list()
    if (!datasets.some(d => d.name === process.env.SANITY_DATASET && d.aclMode === 'private')) throw new HttpError(503, 'Dearly requires a private Sanity dataset. Your public portfolio dataset cannot be used for letters.')
    privacyCheck = { project: key, expires: Date.now() + 60_000 }
  }
  return c
}
async function body(req: IncomingMessage & { body?: unknown }, maxBytes = 60_000) {
  if (req.body !== undefined) {
    const parsed = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    if (Buffer.byteLength(JSON.stringify(parsed)) > maxBytes) throw new HttpError(413, 'This request is too large.')
    return parsed
  }
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (Buffer.byteLength(raw) > maxBytes) throw new HttpError(413, 'This request is too large.')
  }
  try { return JSON.parse(raw || '{}') } catch { throw new HttpError(400, 'Please send valid JSON.') }
}
// Persistent counters work across Vercel instances. IP addresses are HMACed, never stored.
async function limit(c: SanityClient, req: IncomingMessage, scope: string, maximum: number, windowMs: number) {
  const ip = (req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress || 'local').toString().split(',')[0].trim()
  const bucket = Math.floor(Date.now() / windowMs)
  const id = `dearlyRate.${sign(`${scope}:${ip}:${bucket}`, process.env.SESSION_SECRET!)}`
  const result = await c.transaction().createIfNotExists({ _id: id, _type: 'dearlyRate', count: 0, expiresAt: new Date((bucket + 2) * windowMs).toISOString() }).patch(id, p => p.inc({ count: 1 })).commit({ returnDocuments: true })
  const counter = result.find(d => d._id === id)
  if (!counter || Number(counter.count) > maximum) throw new HttpError(429, 'A few too many attempts. Please take a little pause and try again later.')
}
function sessionCookie(value: string, clear = false) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `dearly_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear ? 0 : 43200}${secure}`
}
export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
  const send = (status: number, data: unknown) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(data)) }
  try {
    const url = new URL(req.url || '/', 'http://localhost')
    const path = (url.searchParams.get('route') || url.pathname.replace(/^\/api\/?/, '')).replace(/^\/+|\/+$/g, '')
    const method = req.method || 'GET'
    const secret = process.env.SESSION_SECRET || ''
    const authenticated = validSession(cookieValue(req.headers.cookie, 'dearly_session'), secret)
    if (method === 'GET' && path === 'status') return send(200, { configured: configuration(), authenticated, missing: missingConfiguration() })
    if (!['GET', 'POST', 'PUT', 'DELETE'].includes(method)) throw new HttpError(405, 'This action is not supported.')
    if (method !== 'GET') {
      const origin = req.headers.origin
      if (!origin || origin !== process.env.APP_ORIGIN) throw new HttpError(403, 'This request must come from your Dearly website. Check APP_ORIGIN.')
      if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Please send JSON.')
    }
    const c = await client()
    if (method === 'POST' && path === 'login') {
      await limit(c, req, 'login', 10, 15 * 60_000)
      const input = z.object({ password: z.string().max(500) }).parse(await body(req))
      if (!equal(input.password, process.env.ADMIN_PASSWORD!)) throw new HttpError(401, 'That passphrase didn’t match. Please try again.')
      res.setHeader('Set-Cookie', sessionCookie(makeSession(secret)))
      return send(200, { ok: true })
    }
    if (method === 'POST' && path === 'logout') {
      res.setHeader('Set-Cookie', sessionCookie('', true)); return send(200, { ok: true })
    }
    const publicMatch = path.match(/^public\/([a-f0-9]{48})(\/respond)?$/)
    if (publicMatch && tokenPattern.test(publicMatch[1])) {
      const letter = await c.fetch(`*[_type == "dearlyApology" && shareToken == $token && status == "published"][0]${projection}`, { token: publicMatch[1] } as Record<string, string>)
      if (!letter) throw new HttpError(404, 'This letter isn’t available. It may still be a draft, or its sender may have taken it back.')
      if (method === 'GET' && !publicMatch[2]) return send(200, { ...letterSchema.parse(letter), _id: 'shared', shareToken: publicMatch[1] })
      if (method === 'POST' && publicMatch[2]) {
        await limit(c, req, `reply:${publicMatch[1]}`, 5, 60 * 60_000)
        const reply = z.object({ choice: z.enum(['talk', 'time', 'heard', 'message']), message: z.string().trim().max(2000), requestId: z.uuid(), website: z.string().max(0).optional() }).parse(await body(req))
        if (reply.choice === 'message' && !reply.message) throw new HttpError(400, 'Write a little message, or choose another response.')
        const document = { _id: `dearlyReply.${sign(`${letter._id}:${reply.requestId}`, secret)}`, _type: 'dearlyResponse', apology: { _type: 'reference', _ref: letter._id }, choice: reply.choice, message: reply.message, createdAt: new Date().toISOString() }
        await c.createIfNotExists(document)
        return send(201, { ok: true })
      }
      throw new HttpError(405, 'This action is not supported.')
    }
    if (!authenticated) throw new HttpError(401, 'Please sign in to your private desk.')
    if (path === 'tracks' && method === 'GET') return send(200, await c.fetch('*[_type == "dearlySoundtrack" && defined(audio.asset)] | order(title asc){_id, title, mood, "url": audio.asset->url, "assetRef": audio.asset._ref}'))
    if (path === 'upload' && method === 'POST') {
      await limit(c, req, 'uploads', 30, 60 * 60_000)
      const upload = z.object({ kind: z.enum(['image', 'file']), filename: z.string().min(1).max(150), contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg']), data: z.string().max(3_500_000).regex(/^[A-Za-z0-9+/]*={0,2}$/) }).parse(await body(req, 3_600_000))
      const data = Buffer.from(upload.data, 'base64')
      if (!data.length || data.length > 2_500_000) throw new HttpError(413, 'Please choose a file smaller than 2.5 MB.')
      const valid = upload.contentType === 'image/jpeg' ? data[0] === 255 && data[1] === 216 && data[2] === 255 : upload.contentType === 'image/png' ? data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : upload.contentType === 'image/webp' ? data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP' : data.subarray(0, 3).toString() === 'ID3' || data[0] === 255 && (data[1] & 224) === 224
      if (!valid || (upload.kind === 'file') !== (upload.contentType === 'audio/mpeg')) throw new HttpError(400, 'Choose a JPEG, PNG, WebP photograph or an MP3 audio file.')
      const asset = await c.assets.upload(upload.kind, data, { filename: upload.filename, contentType: upload.contentType })
      return send(201, { url: asset.url, assetRef: asset._id })
    }
    if (path === 'responses' && method === 'GET') return send(200, await c.fetch('*[_type == "dearlyResponse"] | order(createdAt desc)[0...100]{_id, choice, message, createdAt, "letterTitle": apology->title}'))
    if (path === 'letters' && method === 'GET') return send(200, await c.fetch(`*[_type == "dearlyApology"] | order(_updatedAt desc)[0...100]${projection}`))
    if (path === 'letters' && method === 'POST') {
      const input = letterSchema.parse(await body(req))
      const doc = { ...input, _id: `dearly.${randomUUID()}`, _type: 'dearlyApology', shareToken: randomBytes(24).toString('hex'), memories: input.memories.map((m, i) => ({ ...m, _key: `memory${i}`, ...(m.assetRef ? { image: { _type: 'image', asset: { _type: 'reference', _ref: m.assetRef } } } : {}) })), ...(input.musicAssetRef ? { music: { _type: 'file', asset: { _type: 'reference', _ref: input.musicAssetRef } } } : {}) }
      await c.create(doc)
      return send(201, doc)
    }
    const match = path.match(/^letters\/(dearly\.[a-f0-9-]{36})$/)
    if (match && idPattern.test(match[1])) {
      const existing = await c.getDocument(match[1])
      if (!existing || existing._type !== 'dearlyApology') throw new HttpError(404, 'This letter could not be found.')
      if (method === 'PUT') {
        const input = letterSchema.parse(await body(req))
        const memories = input.memories.map((m, i) => ({ ...m, _key: `memory${i}`, ...(m.assetRef ? { image: { _type: 'image', asset: { _type: 'reference', _ref: m.assetRef } } } : {}) }))
        const patch = c.patch(match[1]).set({ ...input, memories })
        if (input.musicAssetRef) patch.set({ music: { _type: 'file', asset: { _type: 'reference', _ref: input.musicAssetRef } } })
        else patch.unset(['music'])
        await patch.commit()
        return send(200, await c.fetch(`*[_id == $id][0]${projection}`, { id: match[1] }))
      }
      if (method === 'DELETE') {
        const responses = await c.fetch<Array<{ _id: string }>>('*[_type == "dearlyResponse" && apology._ref == $id]{_id}', { id: match[1] } as Record<string, string>)
        let tx = c.transaction()
        for (const reply of responses) tx = tx.delete(reply._id)
        tx = tx.delete(`drafts.${match[1]}`).delete(match[1])
        await tx.commit()
        return send(200, { ok: true })
      }
    }
    throw new HttpError(404, 'This page could not be found.')
  } catch (error) {
    if (error instanceof HttpError) return send(error.status, { error: error.message })
    if (error instanceof z.ZodError) return send(400, { error: error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(' · ') })
    console.error('[Dearly API]', error instanceof Error ? error.message.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]') : 'Request failed')
    return send(502, { error: 'We couldn’t reach your private Sanity workspace. Check the dataset, API token permissions, and connection, then try again.' })
  }
}
