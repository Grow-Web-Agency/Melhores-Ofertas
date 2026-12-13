import { AFFILIATE_DISCLOSURE, SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, SITE_TAGLINE } from '../../src/lib/site.js'
import type { PublicCategory, PublicProduct } from './data.js'

export interface PageMeta {
  status: number
  title: string
  description: string
  canonical: string
  image: string | null
  type: 'website' | 'product'
  noindex: boolean
  jsonLd: object[]
  /** HTML semântico servido dentro de #root (o React substitui-o ao arrancar). */
  body: string
}

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' })
export const money = (n: number | null, currency = 'EUR') =>
  n == null ? '' : currency === 'EUR' ? eur.format(n) : new Intl.NumberFormat('pt-PT', { style: 'currency', currency }).format(n)

export const truncate = (s: string, max = 160) => {
  const clean = s.replace(/\s+/g, ' ').trim()
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

export function discount(p: Pick<PublicProduct, 'price' | 'old_price'>): number | null {
  if (!p.price || !p.old_price || p.old_price <= p.price) return null
  return Math.round((1 - p.price / p.old_price) * 100)
}

function productSummary(p: PublicProduct): string {
  const parts = [p.title]
  if (p.price != null) parts.push(`por ${money(p.price, p.currency)}`)
  const d = discount(p)
  if (d) parts.push(`(-${d}%, antes ${money(p.old_price, p.currency)})`)
  return parts.join(' ')
}

// ---------- JSON-LD ----------

function orgLd(base: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base}/#org`,
    name: SITE_NAME,
    url: `${base}/`,
    logo: `${base}/favicon.svg`,
  }
}

function websiteLd(base: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    name: SITE_NAME,
    url: `${base}/`,
    inLanguage: 'pt-PT',
    description: SITE_DESCRIPTION,
    publisher: { '@id': `${base}/#org` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${base}/pesquisa?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }
}

function breadcrumbLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  }
}

function itemListLd(name: string, products: PublicProduct[], base: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 50).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${base}/p/${p.slug}`,
      name: p.title,
    })),
  }
}

function productLd(p: PublicProduct, base: string, category?: PublicCategory) {
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${base}/p/${p.slug}#product`,
    name: p.title,
    url: `${base}/p/${p.slug}`,
    description: p.description ?? p.title,
  }
  if (p.image_url) ld.image = [p.image_url]
  if (p.asin) ld.sku = p.asin
  if (category) ld.category = category.name
  if (p.price != null) {
    ld.offers = {
      '@type': 'Offer',
      price: p.price.toFixed(2),
      priceCurrency: p.currency || 'EUR',
      url: `${base}/p/${p.slug}`,
      seller: { '@type': 'Organization', name: 'Amazon.es' },
    }
  }
  return ld
}

// ---------- HTML do corpo (sem JS) ----------

function productListHtml(products: PublicProduct[], base: string): string {
  if (!products.length) return '<p>Ainda não há produtos aqui.</p>'
  return `<ul>${products
    .map((p) => {
      const d = discount(p)
      return `<li><a href="${base}/p/${esc(p.slug)}">${esc(p.title)}</a>${
        p.price != null ? ` — ${esc(money(p.price, p.currency))}` : ''
      }${d ? ` <small>(-${d}%, antes ${esc(money(p.old_price, p.currency))})</small>` : ''}</li>`
    })
    .join('')}</ul>`
}

function shell(base: string, categories: PublicCategory[], main: string): string {
  const nav = categories.map((c) => `<li><a href="${base}/categoria/${esc(c.slug)}">${esc(c.name)}</a></li>`).join('')
  return `<div class="mx-auto max-w-5xl p-4 text-[#0f1111]">
<header><a href="${base}/"><strong>${esc(SITE_NAME)}</strong></a> — ${esc(SITE_TAGLINE)}
<nav aria-label="Categorias"><ul><li><a href="${base}/ofertas">Ofertas</a></li><li><a href="${base}/mais-clicados">Mais clicados</a></li>${nav}</ul></nav></header>
<main>${main}</main>
<footer><p>${esc(AFFILIATE_DISCLOSURE)}</p></footer>
</div>`
}

// ---------- Rotas ----------

export interface RouteData {
  categories: PublicCategory[]
  loadProducts: (opts?: { categoryId?: string; onSale?: boolean; limit?: number }) => Promise<PublicProduct[]>
  loadProduct: (slug: string) => Promise<PublicProduct | null>
  loadPopular: (limit?: number) => Promise<PublicProduct[]>
}

export async function buildPage(path: string, base: string, data: RouteData): Promise<PageMeta> {
  const clean = (path.split('?')[0] || '/').replace(/\/+$/, '') || '/'
  const { categories } = data
  const home = { name: 'Início', url: `${base}/` }
  const page = (p: Omit<PageMeta, 'body'> & { main: string }): PageMeta => ({ ...p, body: shell(base, categories, p.main) })

  if (clean === '/') {
    const products = await data.loadProducts({ limit: 60 })
    const sections = categories
      .map((c) => {
        const items = products.filter((p) => p.category_id === c.id).slice(0, 8)
        return items.length
          ? `<section><h2><a href="${base}/categoria/${esc(c.slug)}">${esc(c.name)}</a></h2>${productListHtml(items, base)}</section>`
          : ''
      })
      .join('')
    return page({
      status: 200,
      title: `${SITE_NAME} — ${SITE_TAGLINE}`,
      description: SITE_DESCRIPTION,
      canonical: `${base}/`,
      image: products.find((p) => p.featured && p.image_url)?.image_url ?? products.find((p) => p.image_url)?.image_url ?? null,
      type: 'website',
      noindex: false,
      jsonLd: [orgLd(base), websiteLd(base), itemListLd('Novidades', products.slice(0, 20), base)],
      main: `<h1>${esc(SITE_NAME)}: os melhores produtos da Amazon</h1><p>${esc(SITE_DESCRIPTION)}</p>${sections}<section><h2>Novidades</h2>${productListHtml(products.slice(0, 20), base)}</section>`,
    })
  }

  let m = clean.match(/^\/categoria\/([^/]+)$/)
  if (m) {
    const cat = categories.find((c) => c.slug === decodeURIComponent(m![1]))
    if (cat) {
      const products = await data.loadProducts({ categoryId: cat.id })
      const url = `${base}/categoria/${cat.slug}`
      return page({
        status: 200,
        title: `${cat.name}: melhores produtos e ofertas | ${SITE_NAME}`,
        description: truncate(
          `Os melhores produtos de ${cat.name} na Amazon, escolhidos a dedo: ${products.slice(0, 3).map((p) => p.title).join(', ') || 'recomendações atualizadas'}.`,
        ),
        canonical: url,
        image: products.find((p) => p.image_url)?.image_url ?? null,
        type: 'website',
        noindex: false,
        jsonLd: [breadcrumbLd([home, { name: cat.name, url }]), itemListLd(cat.name, products, base)],
        main: `<h1>${esc(cat.name)}</h1><p>${products.length} produtos recomendados em ${esc(cat.name)}.</p>${productListHtml(products, base)}`,
      })
    }
  }

  m = clean.match(/^\/p\/([^/]+)$/)
  if (m) {
    const p = await data.loadProduct(decodeURIComponent(m[1]))
    if (p) {
      const cat = categories.find((c) => c.id === p.category_id)
      const url = `${base}/p/${p.slug}`
      const d = discount(p)
      const crumbs = [home, ...(cat ? [{ name: cat.name, url: `${base}/categoria/${cat.slug}` }] : []), { name: p.title, url }]
      return page({
        status: 200,
        title: `${truncate(p.title, 70)}${p.price != null ? ` — ${money(p.price, p.currency)}` : ''} | ${SITE_NAME}`,
        description: truncate(p.description ? `${productSummary(p)}. ${p.description}` : `${productSummary(p)}. Recomendado por ${SITE_NAME}; compra na Amazon.es.`),
        canonical: url,
        image: p.image_url,
        type: 'product',
        noindex: false,
        jsonLd: [breadcrumbLd(crumbs), productLd(p, base, cat)],
        main: `<nav aria-label="Breadcrumb">${crumbs.map((c) => `<a href="${c.url}">${esc(c.name)}</a>`).join(' › ')}</nav>
<article><h1>${esc(p.title)}</h1>
${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.title)}" width="300" height="300" style="max-width:300px;height:auto;object-fit:contain">` : ''}
<dl>${p.price != null ? `<dt>Preço</dt><dd>${esc(money(p.price, p.currency))}${d ? ` (-${d}%, antes ${esc(money(p.old_price, p.currency))})` : ''}</dd>` : ''}${
          p.rating != null ? `<dt>Avaliação</dt><dd>${p.rating.toLocaleString('pt-PT')} de 5</dd>` : ''
        }${cat ? `<dt>Categoria</dt><dd><a href="${base}/categoria/${esc(cat.slug)}">${esc(cat.name)}</a></dd>` : ''}${p.asin ? `<dt>ASIN</dt><dd>${esc(p.asin)}</dd>` : ''}</dl>
${p.description ? `<h2>Porque recomendamos</h2><p>${esc(p.description).replace(/\n/g, '<br>')}</p>` : ''}
<p><a href="${base}/go/${esc(p.slug)}" rel="sponsored nofollow">Ver na Amazon</a></p></article>`,
      })
    }
  }

  if (clean === '/ofertas') {
    const products = await data.loadProducts({ onSale: true })
    return page({
      status: 200,
      title: `Ofertas e descontos na Amazon | ${SITE_NAME}`,
      description: truncate(`Os produtos recomendados com desconto face ao preço de referência na Amazon.es. ${products.length} ofertas selecionadas.`),
      canonical: `${base}/ofertas`,
      image: products.find((p) => p.image_url)?.image_url ?? null,
      type: 'website',
      noindex: false,
      jsonLd: [breadcrumbLd([home, { name: 'Ofertas', url: `${base}/ofertas` }]), itemListLd('Ofertas', products, base)],
      main: `<h1>Ofertas</h1>${productListHtml(products, base)}`,
    })
  }

  if (clean === '/mais-clicados') {
    const products = await data.loadPopular(40)
    return page({
      status: 200,
      title: `Produtos mais procurados | ${SITE_NAME}`,
      description: 'Os produtos recomendados mais procurados pelos visitantes nos últimos 30 dias.',
      canonical: `${base}/mais-clicados`,
      image: products.find((p) => p.image_url)?.image_url ?? null,
      type: 'website',
      noindex: false,
      jsonLd: [breadcrumbLd([home, { name: 'Mais clicados', url: `${base}/mais-clicados` }]), itemListLd('Mais clicados', products, base)],
      main: `<h1>Mais clicados</h1>${productListHtml(products, base)}`,
    })
  }

  if (clean === '/pesquisa') {
    return page({
      status: 200,
      title: `Pesquisa | ${SITE_NAME}`,
      description: SITE_DESCRIPTION,
      canonical: `${base}/pesquisa`,
      image: null,
      type: 'website',
      noindex: true, // resultados de pesquisa não devem ser indexados
      jsonLd: [],
      main: '<h1>Pesquisa</h1>',
    })
  }

  return page({
    status: 404,
    title: `Página não encontrada | ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
    canonical: `${base}${clean}`,
    image: null,
    type: 'website',
    noindex: true,
    jsonLd: [],
    main: `<h1>Página não encontrada</h1><p><a href="${base}/">Voltar ao início</a></p>`,
  })
}

/** Injeta as meta tags e o corpo no index.html gerado pelo Vite. */
export function renderHtml(template: string, meta: PageMeta, opts: { indexable: boolean }): string {
  const robots = meta.noindex || !opts.indexable ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'
  // data-rh="true" → o react-helmet-async assume estas tags e substitui-as na navegação (sem duplicados)
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta data-rh="true" name="description" content="${esc(meta.description)}">`,
    `<meta data-rh="true" name="robots" content="${robots}">`,
    `<link data-rh="true" rel="canonical" href="${esc(meta.canonical)}">`,
    `<meta data-rh="true" property="og:site_name" content="${esc(SITE_NAME)}">`,
    `<meta data-rh="true" property="og:locale" content="${SITE_LOCALE}">`,
    `<meta data-rh="true" property="og:type" content="${meta.type === 'product' ? 'product' : 'website'}">`,
    `<meta data-rh="true" property="og:title" content="${esc(meta.title)}">`,
    `<meta data-rh="true" property="og:description" content="${esc(meta.description)}">`,
    `<meta data-rh="true" property="og:url" content="${esc(meta.canonical)}">`,
    ...(meta.image ? [`<meta data-rh="true" property="og:image" content="${esc(meta.image)}">`] : []),
    `<meta data-rh="true" name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}">`,
    `<meta data-rh="true" name="twitter:title" content="${esc(meta.title)}">`,
    `<meta data-rh="true" name="twitter:description" content="${esc(meta.description)}">`,
    ...(meta.image ? [`<meta data-rh="true" name="twitter:image" content="${esc(meta.image)}">`] : []),
    ...meta.jsonLd.map((ld) => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`),
  ].join('\n    ')

  return template
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name="description"[^>]*>\s*/i, '')
    .replace('</head>', `    ${tags}\n  </head>`)
    .replace(/<div id="root"><\/div>/, `<div id="root">${meta.body}</div>`)
}
