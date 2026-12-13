import * as cheerio from 'cheerio'

export interface ProductPreview {
  asin: string | null
  title: string | null
  image_url: string | null
  price: number | null
  old_price: number | null
  rating: number | null
  final_url: string | null
  missing: string[]
}

const ASIN_PATTERNS = [
  /\/dp\/([A-Z0-9]{10})(?=[/?#]|$)/i,
  /\/gp\/product\/([A-Z0-9]{10})(?=[/?#]|$)/i,
  /\/gp\/aw\/d\/([A-Z0-9]{10})(?=[/?#]|$)/i,
  /\/product\/([A-Z0-9]{10})(?=[/?#]|$)/i,
  /[?&]asin=([A-Z0-9]{10})(?=&|$)/i,
]

export function extractAsin(url: string): string | null {
  for (const re of ASIN_PATTERNS) {
    const m = url.match(re)
    if (m) return m[1].toUpperCase()
  }
  return null
}

const AMAZON_TLDS =
  'com|es|pt|co\\.uk|de|fr|it|nl|pl|se|be|ie|com\\.be|com\\.br|com\\.mx|ca|co\\.jp|in|com\\.au|com\\.tr|sa|ae|eg|sg'
const AMAZON_HOST = new RegExp(`(^|\\.)(amazon\\.(${AMAZON_TLDS})|amzn\\.(to|eu|asia)|a\\.co|link\\.amazon|amzlinks\\.in)$`, 'i')

export function isAmazonUrl(raw: string): boolean {
  try {
    const u = new URL(raw)
    return (u.protocol === 'https:' || u.protocol === 'http:') && AMAZON_HOST.test(u.hostname)
  } catch {
    return false
  }
}

/** "1.234,56 €" | "€1,234.56" | "29,99€" → número */
export function parsePrice(text: string | undefined | null): number | null {
  if (!text) return null
  const cleaned = text.replace(/[^\d.,]/g, '')
  if (!cleaned) return null
  const lastComma = cleaned.lastIndexOf(',')
  const lastDot = cleaned.lastIndexOf('.')
  let normalized: string
  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else {
    normalized = cleaned.replace(/,/g, '')
  }
  const n = Number.parseFloat(normalized)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}

/** "4,5 de 5 estrellas" | "4.5 out of 5 stars" → 4.5 */
export function parseRating(text: string | undefined | null): number | null {
  if (!text) return null
  const m = text.match(/(\d+[.,]\d|\d)/)
  if (!m) return null
  const n = Number.parseFloat(m[1].replace(',', '.'))
  return n >= 0 && n <= 5 ? n : null
}

function pickLargestDynamicImage(json: string | undefined): string | null {
  if (!json) return null
  try {
    const obj = JSON.parse(json) as Record<string, [number, number]>
    let best: string | null = null
    let bestArea = 0
    for (const [url, [w, h]] of Object.entries(obj)) {
      if (w * h > bestArea) {
        best = url
        bestArea = w * h
      }
    }
    return best
  } catch {
    return null
  }
}

export function parseProductHtml(html: string, finalUrl: string | null): ProductPreview {
  const $ = cheerio.load(html)
  const meta = (name: string) =>
    $(`meta[property="${name}"]`).attr('content') ?? $(`meta[name="${name}"]`).attr('content') ?? null

  const title =
    $('#productTitle').text().trim() ||
    meta('og:title')?.replace(/^Amazon\.[a-z.]+:\s*/i, '').trim() ||
    $('title').text().replace(/^Amazon\.[a-z.]+:\s*/i, '').replace(/\s*:\s*Amazon\.[a-z.]+.*$/i, '').trim() ||
    null

  const landing = $('#landingImage, #imgBlkFront, #ebooksImgBlkFront').first()
  const image_url =
    landing.attr('data-old-hires') ||
    pickLargestDynamicImage(landing.attr('data-a-dynamic-image')) ||
    landing.attr('src') ||
    meta('og:image') ||
    null

  const priceText =
    $('#corePrice_feature_div .a-price .a-offscreen').first().text() ||
    $('#corePriceDisplay_desktop_feature_div .a-price .a-offscreen').first().text() ||
    $('.priceToPay .a-offscreen').first().text() ||
    $('#priceblock_ourprice, #priceblock_dealprice, #kindle-price').first().text() ||
    $('.a-price .a-offscreen').first().text()
  const price = parsePrice(priceText)

  const oldPriceText =
    $('.basisPrice .a-offscreen').first().text() || $('.a-price.a-text-price .a-offscreen').first().text()
  const old_price = parsePrice(oldPriceText)

  const rating = parseRating(
    $('#acrPopover').attr('title') || $('#acrPopover .a-icon-alt').first().text() || $('.a-icon-star .a-icon-alt').first().text(),
  )

  const canonical = $('link[rel="canonical"]').attr('href') ?? null
  const asin =
    (finalUrl && extractAsin(finalUrl)) ||
    (canonical && extractAsin(canonical)) ||
    ($('#ASIN').attr('value') ?? $('input[name="ASIN"]').attr('value') ?? null)

  const result: ProductPreview = {
    asin,
    title: title || null,
    image_url,
    price,
    old_price: old_price && price && old_price > price ? old_price : null,
    rating,
    final_url: finalUrl,
    missing: [],
  }
  result.missing = (['title', 'image_url', 'price'] as const).filter((k) => result[k] == null)
  return result
}

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'pt-PT,pt;q=0.9,es;q=0.8,en;q=0.7',
}

/** Segue redirects manualmente (para validar que cada salto continua na Amazon). */
export async function resolveUrl(url: string, maxHops = 6): Promise<{ finalUrl: string; html: string | null }> {
  let current = url
  for (let i = 0; i < maxHops; i++) {
    if (!isAmazonUrl(current)) throw new Error('O link não é da Amazon')
    const res = await fetch(current, { headers: BROWSER_HEADERS, redirect: 'manual', signal: AbortSignal.timeout(8000) })
    const location = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && location) {
      current = new URL(location, current).toString()
      continue
    }
    const html = res.ok ? await res.text() : null
    return { finalUrl: current, html }
  }
  return { finalUrl: current, html: null }
}

export async function fetchPreview(url: string): Promise<ProductPreview> {
  const { finalUrl, html } = await resolveUrl(url)
  const empty: ProductPreview = {
    asin: extractAsin(finalUrl),
    title: null,
    image_url: null,
    price: null,
    old_price: null,
    rating: null,
    final_url: finalUrl,
    missing: ['title', 'image_url', 'price'],
  }
  // Página de captcha / bloqueio
  const blocked = html != null && /captcha|api-services-support@amazon/i.test(html.slice(0, 20000)) && !html.includes('productTitle')
  if (!html || blocked) {
    return empty
  }
  const parsed = parseProductHtml(html, finalUrl)
  return { ...parsed, asin: parsed.asin ?? empty.asin }
}
