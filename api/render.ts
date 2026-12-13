import type { VercelRequest, VercelResponse } from '@vercel/node'
import { readFile } from 'node:fs/promises'
import { APP_HTML } from './_generated/app-html.js'
import { getCategories, getPopular, getProduct, getProducts } from './_lib/data.js'
import { buildPage, renderHtml } from './_lib/seo.js'
import { isIndexable, siteUrl } from './_lib/site.js'

/**
 * Serve as páginas públicas com HTML pré-preenchido (title, meta, Open Graph, JSON-LD
 * e conteúdo semântico) para o Google e crawlers de IA que não executam JavaScript.
 * O React arranca por cima e substitui o conteúdo de #root.
 */
let devTemplate: string | null = null

async function getTemplate(): Promise<string> {
  if (APP_HTML) return APP_HTML // produção: HTML deste build, embutido na função
  devTemplate ??= await readFile(`${process.cwd()}/index.html`, 'utf8') // dev
  return devTemplate
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = typeof req.query.path === 'string' ? req.query.path : '/'
  const path = `/${raw.replace(/^\/+/, '')}`
  const base = siteUrl(req)

  let template: string
  try {
    template = await getTemplate()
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
