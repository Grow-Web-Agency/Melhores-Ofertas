import { createHash } from 'node:crypto'

const BOT_RE =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|headless|lighthouse|curl|wget|python-requests|axios|node-fetch/i

export function isBot(ua: string | undefined): boolean {
  if (!ua) return true
  return BOT_RE.test(ua)
}

export function detectDevice(ua: string | undefined): 'mobile' | 'tablet' | 'desktop' {
  if (!ua) return 'desktop'
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'tablet'
  if (/mobi|iphone|android/i.test(ua)) return 'mobile'
  return 'desktop'
}

export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32)
}

/** Guarda só o host do referrer (sem caminho/parâmetros). Ignora o próprio site. */
export function referrerHost(ref: string | undefined, ownHost: string | undefined): string | null {
  if (!ref) return null
  try {
    const host = new URL(ref).hostname.replace(/^www\./, '')
    if (ownHost && host === ownHost.replace(/^www\./, '').split(':')[0]) return null
    return host
  } catch {
    return null
  }
}
