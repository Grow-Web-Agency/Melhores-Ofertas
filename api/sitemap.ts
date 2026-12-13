import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getCategories, getProducts } from './_lib/data.js'
import { esc } from './_lib/seo.js'
import { siteUrl } from './_lib/site.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const base = siteUrl(req)
  try {
    const [categories, products] = await Promise.all([getCategories(), getProducts({ limit: 5000 })])
    const latest = products.reduce((m, p) => (p.updated_at > m ? p.updated_at : m), '')
    const day = (iso: string) => iso.slice(0, 10)
    const url = (loc: string, lastmod?: string, image?: string | null, title?: string) =>
      `  <url>\n    <loc>${esc(loc)}</loc>${lastmod ? `\n    <lastmod>${day(lastmod)}</lastmod>` : ''}${
        image ? `\n    <image:image><image:loc>${esc(image)}</image:loc>${title ? `<image:title>${esc(title)}</image:title>` : ''}</image:image>` : ''
      }\n  </url>`

    const entries = [
      url(`${base}/`, latest || undefined),
      url(`${base}/ofertas`, latest || undefined),
      url(`${base}/mais-clicados`),
      ...categories.map((c) => {
        const mod = products.filter((p) => p.category_id === c.id).reduce((m, p) => (p.updated_at > m ? p.updated_at : m), '')
        return url(`${base}/categoria/${c.slug}`, mod || undefined)
      }),
      ...products.map((p) => url(`${base}/p/${p.slug}`, p.updated_at, p.image_url, p.title)),
    ]
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join('\n')}\n</urlset>\n`,
    )
  } catch (err) {
    console.error('sitemap', err)
    return res.status(503).setHeader('Retry-After', '300').send('Sitemap temporariamente indisponível')
  }
}
