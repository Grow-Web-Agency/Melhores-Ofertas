import type { VercelRequest, VercelResponse } from '@vercel/node'
import { AFFILIATE_DISCLOSURE, SITE_DESCRIPTION, SITE_NAME } from '../src/lib/site.js'
import { getCategories, getProducts, type PublicProduct } from './_lib/data.js'
import { discount, money } from './_lib/seo.js'
import { siteUrl } from './_lib/site.js'

/** /llms.txt (índice, formato llmstxt.org) e /llms-full.txt (catálogo completo em Markdown). */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const full = req.query.full === '1'
  const base = siteUrl(req)
  try {
    const [categories, products] = await Promise.all([getCategories(), getProducts({ limit: 5000 })])
    const line = (p: PublicProduct) => {
      const d = discount(p)
      const price = p.price != null ? ` — ${money(p.price, p.currency)}${d ? ` (-${d}%, antes ${money(p.old_price, p.currency)})` : ''}` : ''
      return `- [${p.title}](${base}/p/${p.slug})${price}`
    }

    const out: string[] = [
      `# ${SITE_NAME}`,
      '',
      `> ${SITE_DESCRIPTION}`,
      '',
      `${SITE_NAME} é um site português (pt-PT) de recomendações de produtos da Amazon Espanha (amazon.es), com preços em euros. Cada produto tem uma página com preço indicativo, desconto, avaliação e o motivo da recomendação; o botão "Ver na Amazon" leva à loja.`,
      '',
      `Nota: ${AFFILIATE_DISCLOSURE} Os preços são indicativos e foram registados na data da última atualização de cada produto.`,
      '',
      '## Secções',
      '',
      `- [Início](${base}/): destaques, novidades e categorias`,
      `- [Ofertas](${base}/ofertas): produtos com desconto face ao preço de referência`,
      `- [Mais clicados](${base}/mais-clicados): os mais procurados nos últimos 30 dias`,
      `- [Sitemap](${base}/sitemap.xml)`,
      ...(full ? [] : [`- [Catálogo completo em Markdown](${base}/llms-full.txt): todos os produtos com preço, avaliação e descrição`]),
      '',
      '## Categorias',
      '',
      ...categories.map((c) => {
        const n = products.filter((p) => p.category_id === c.id).length
        return `- [${c.name}](${base}/categoria/${c.slug}): ${n} produto${n === 1 ? '' : 's'}`
      }),
      '',
    ]

    if (full) {
      for (const c of [...categories, { id: null as unknown as string, name: 'Outros', slug: '', sort_order: 999 }]) {
        const items = products.filter((p) => (c.id ? p.category_id === c.id : !p.category_id || !categories.some((x) => x.id === p.category_id)))
        if (!items.length) continue
        out.push(`## ${c.name}`, '')
        for (const p of items) {
          const d = discount(p)
          out.push(`### ${p.title}`, '', `- Página: ${base}/p/${p.slug}`)
          if (p.price != null) out.push(`- Preço: ${money(p.price, p.currency)}${d ? ` (-${d}%, antes ${money(p.old_price, p.currency)})` : ''}`)
          if (p.rating != null) out.push(`- Avaliação: ${p.rating.toLocaleString('pt-PT')} de 5`)
          if (p.asin) out.push(`- ASIN Amazon: ${p.asin}`)
          out.push(`- Atualizado: ${p.updated_at.slice(0, 10)}`)
          if (p.description) out.push('', p.description.trim())
          out.push('')
        }
      }
    } else {
      const featured = products.filter((p) => p.featured)
      const recent = products.slice(0, 25)
      if (featured.length) out.push('## Destaques', '', ...featured.map(line), '')
      out.push('## Produtos recentes', '', ...recent.map(line), '')
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).send(out.join('\n'))
  } catch (err) {
    console.error('llms', err)
    return res.status(503).setHeader('Retry-After', '300').send('Temporariamente indisponível')
  }
}
