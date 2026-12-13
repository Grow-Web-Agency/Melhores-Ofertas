import type { VercelRequest } from '@vercel/node'

/** URL pública do site. Usa SITE_URL se definido (domínio próprio), senão o host do pedido. */
export function siteUrl(req: VercelRequest): string {
  const fromEnv = process.env.SITE_URL?.replace(/\/+$/, '')
  if (fromEnv) return fromEnv
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host ?? 'localhost'
  const proto = (req.headers['x-forwarded-proto'] as string | undefined) ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto.split(',')[0]}://${host.split(',')[0]}`
}

/** Só a produção é indexável; previews da Vercel e localhost ficam de fora. */
export function isIndexable(req: VercelRequest): boolean {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return false
  const host = req.headers.host ?? ''
  return !/^(localhost|127\.0\.0\.1)/.test(host)
}
