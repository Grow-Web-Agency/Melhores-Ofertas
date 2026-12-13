import type { VercelRequest, VercelResponse } from '@vercel/node'
import { readFile } from 'node:fs/promises'
import { getCategories, getPopular, getProduct, getProducts } from './_lib/data.js'
import { buildPage, renderHtml } from './_lib/seo.js'
import { isIndexable, siteUrl } from './_lib/site.js'

/**
 * Serve as páginas públicas com HTML pré-preenchido (title, meta, Open Graph, JSON-LD
 * e conteúdo semântico) para o Google e crawlers de IA que não executam JavaScript.
 * O React arranca por cima e substitui o conteúdo de #root.
 */
let cachedTemplate: { html: string; at: number } | null = null

const isAppTemplate = (html: string) => html.includes('<div id="root"></div>') && html.includes('/assets/')

async function getTemplate(origin: string): Promise<string> {
  if (cachedTemplate && Date.now() - cachedTemplate.at < 5 * 60_000) return cachedTemplate.html
  // O URL do deploy (*-hash.vercel.app) está protegido pela Vercel Authentication e redireciona
  // para o login; por isso usa primeiro o domínio de produção e nunca segue redirects.
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const candidates = [...new Set([...(prod ? [`https://${prod}`] : []), origin])]
  let html: string | null = null
  for (const base of candidates) {
    try {
      const res = await fetch(`${base}/_app.html`, { redirect: 'manual', signal: AbortSignal.timeout(4000) })
      const text = res.ok ? await res.text() : ''
      if (isAppTemplate(text)) {
        html = text
        break
      }
    } catch {
      /* tenta o próximo */
    }
  }
  if (!html) {
    try {
      const local = await readFile(`${process.cwd()}/index.html`, 'utf8') // dev
      if (local.includes('<div id="root"></div>')) html = local
    } catch {
      /* sem template */
    }
  }
  if (!html) throw new Error(`template indisponível (${candidates.join(', ')})`)
  cachedTemplate = { html, at: Date.now() }
  return html
}

function requestOrigin(req: VercelRequest): string {
  const host = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0] ?? req.headers.host ?? 'localhost'
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = typeof req.query.path === 'string' ? req.query.path : '/'
  const path = `/${raw.replace(/^\/+/, '')}`
  const origin = requestOrigin(req)
  const base = siteUrl(req)

  let template: string
  try {
    template = await getTemplate(origin)
  } catch (err) {
    console.error('render: template', err)
    return res.status(500).send('Erro temporário. Tenta novamente.')
  }

  try {
    const categories = await getCategories()
    const meta = await buildPage(path, base, {
      categories,
      loadProducts: getProducts,
      loadProduct: getProduct,
      loadPopular: getPopular,
    })
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400')
    if (!isIndexable(req)) res.setHeader('X-Robots-Tag', 'noindex')
    return res.status(meta.status).send(renderHtml(template, meta, { indexable: isIndexable(req) }))
  } catch (err) {
    // Se a base de dados falhar, serve a SPA normal (o browser trata do resto)
    console.error('render: dados', err)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).send(template)
  }
}
