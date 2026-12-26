import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export function equal(a: string, b: string) {
  const aa = createHmac('sha256', 'dearly-constant-time-comparison').update(a).digest()
  const bb = createHmac('sha256', 'dearly-constant-time-comparison').update(b).digest()
  return timingSafeEqual(aa, bb)
}
export function sign(value: string, secret: string) { return createHmac('sha256', secret).update(value).digest('base64url') }
export function makeSession(secret: string, now = Date.now()) {
  const value = `${now + 12 * 60 * 60 * 1000}.${randomBytes(16).toString('hex')}`
  return `${value}.${sign(value, secret)}`
}
export function validSession(cookie: string, secret: string, now = Date.now()) {
  if (!secret || !cookie) return false
  const parts = cookie.split('.')
  if (parts.length !== 3) return false
  const [expires, nonce, signature] = parts
  return Number(expires) > now && Number(expires) <= now + 12 * 60 * 60 * 1000 && equal(signature, sign(`${expires}.${nonce}`, secret))
}
export function cookieValue(header: string | undefined, name: string) {
  return (header || '').split(';').map(v => v.trim()).find(v => v.startsWith(`${name}=`))?.slice(name.length + 1) || ''
}
