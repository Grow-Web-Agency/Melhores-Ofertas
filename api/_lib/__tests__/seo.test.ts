import { describe, expect, it } from 'vitest'
import type { PublicCategory, PublicProduct } from '../data.js'
import { buildPage, renderHtml, type RouteData } from '../seo.js'

const base = 'https://exemplo.pt'
const cat: PublicCategory = { id: 'c1', name: 'Tecnologia', slug: 'tecnologia', sort_order: 1 }
const prod: PublicProduct = {
  id: 'p1', slug: 'monitor-lg', asin: 'B0H2ZM2G28', title: 'Monitor LG <25">', image_url: 'https://img/x.jpg',
  price: 99, old_price: 131.13, currency: 'EUR', rating: 4.5, category_id: 'c1', badge: null,
  description: 'Ótimo para jogos.', featured: true, created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-10T00:00:00Z',
}
const data: RouteData = {
  categories: [cat],
  loadProducts: async () => [prod],
  loadProduct: async (slug) => (slug === prod.slug ? prod : null),
  loadPopular: async () => [prod],
}
const TEMPLATE = '<html><head><title>x</title><meta name="description" content="y"></head><body><div id="root"></div></body></html>'

describe('buildPage', () => {
  it('produto: title, canonical, JSON-LD Product com oferta e breadcrumb', async () => {
    const m = await buildPage('/p/monitor-lg', base, data)
    expect(m.status).toBe(200)
    expect(m.canonical).toBe(`${base}/p/monitor-lg`)
    expect(m.title).toContain('99,00')
    const product = m.jsonLd.find((x) => (x as { '@type': string })['@type'] === 'Product') as Record<string, any>
    expect(product.offers).toMatchObject({ price: '99.00', priceCurrency: 'EUR' })
    expect(product.sku).toBe('B0H2ZM2G28')
    expect(m.jsonLd.some((x) => (x as { '@type': string })['@type'] === 'BreadcrumbList')).toBe(true)
    expect(m.body).toContain('rel="sponsored nofollow"')
  })

  it('home tem WebSite com SearchAction', async () => {
    const m = await buildPage('/', base, data)
    expect(JSON.stringify(m.jsonLd)).toContain('SearchAction')
    expect(m.noindex).toBe(false)
  })

  it('categoria inexistente e produto inexistente → 404 noindex', async () => {
    for (const path of ['/categoria/nada', '/p/nada', '/qualquer']) {
      const m = await buildPage(path, base, data)
      expect(m.status).toBe(404)
      expect(m.noindex).toBe(true)
    }
  })

  it('pesquisa não é indexável', async () => {
    expect((await buildPage('/pesquisa?q=x', base, data)).noindex).toBe(true)
  })
})

describe('renderHtml', () => {
  it('escapa HTML, substitui title/description e preenche #root', async () => {
    const html = renderHtml(TEMPLATE, await buildPage('/p/monitor-lg', base, data), { indexable: true })
    expect(html).not.toContain('<title>x</title>')
    expect(html).not.toContain('content="y"')
    expect(html).toContain('Monitor LG &lt;25&quot;&gt;')
    expect(html).not.toContain('<25">')
    expect(html).toContain('<link data-rh="true" rel="canonical" href="https://exemplo.pt/p/monitor-lg">')
    expect(html).toContain('application/ld+json')
    expect(html).toMatch(/<div id="root">.+<\/div>/s)
  })

  it('JSON-LD não permite fechar a tag script', async () => {
    const evil = { ...prod, description: '</script><script>alert(1)</script>' }
    const m = await buildPage('/p/monitor-lg', base, { ...data, loadProduct: async () => evil })
    const html = renderHtml(TEMPLATE, m, { indexable: true })
    expect(html).not.toContain('</script><script>alert(1)')
  })

  it('fora de produção força noindex', async () => {
    const html = renderHtml(TEMPLATE, await buildPage('/', base, data), { indexable: false })
    expect(html).toContain('content="noindex, follow"')
  })
})
