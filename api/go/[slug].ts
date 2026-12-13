import type { VercelRequest, VercelResponse } from '@vercel/node'
import { supabaseAdmin } from '../_lib/supabaseAdmin.js'
import { detectDevice, hashIp, isBot, referrerHost } from '../_lib/tracking.js'

const DEDUPE_SECONDS = 30

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const slug = typeof req.query.slug === 'string' ? req.query.slug : ''
  let db: ReturnType<typeof supabaseAdmin>
  let product: { id: string; affiliate_url: string } | null = null
  try {
    db = supabaseAdmin()
    const { data, error } = await db
      .from('products')
      .select('id, affiliate_url')
      .eq('slug', slug)
      .eq('active', true)
      .maybeSingle()
    if (error) throw error
    product = data
  } catch (err) {
    console.error('go: falha ao obter o produto', err)
    res.setHeader('Location', '/')
    return res.status(302).end()
  }

  if (!product) {
    res.setHeader('Location', '/')
    return res.status(302).end()
  }

  const ua = req.headers['user-agent']
  if (!isBot(ua)) {
    try {
      const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? 'unknown'
      const ipHash = hashIp(ip, process.env.IP_HASH_SALT ?? 'change-me')
      const since = new Date(Date.now() - DEDUPE_SECONDS * 1000).toISOString()

      const { count } = await db
        .from('clicks')
        .select('id', { count: 'exact', head: true })
        .eq('product_id', product.id)
        .eq('ip_hash', ipHash)
        .gte('created_at', since)

      if (!count) {
        const utm = typeof req.query.utm_source === 'string' ? req.query.utm_source.slice(0, 64) : null
        await db.from('clicks').insert({
          product_id: product.id,
          // o site envia ?ref=<host de origem da visita>; se não houver, usa o header Referer
          referrer:
            (typeof req.query.ref === 'string' && /^[a-z0-9.-]{1,100}$/i.test(req.query.ref) ? req.query.ref : null) ??
            referrerHost(req.headers.referer, req.headers.host),
          device: detectDevice(ua),
          country: (req.headers['x-vercel-ip-country'] as string | undefined) ?? null,
          ip_hash: ipHash,
          utm_source: utm,
        })
      }
    } catch (err) {
      // Nunca bloquear o redirect por causa do tracking
      console.error('click tracking failed', err)
    }
  }

  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  res.setHeader('Location', product.affiliate_url)
  return res.status(302).end()
}
