import { describe, expect, it } from 'vitest'
import { extractAsin, isAmazonUrl, parsePrice, parseProductHtml, parseRating } from '../amazon.js'

describe('extractAsin', () => {
  it.each([
    ['https://www.amazon.es/dp/B07BR5TZMX', 'B07BR5TZMX'],
    ['https://www.amazon.es/Echo-Dot/dp/B07PHPXHQS/ref=sr_1_1?tag=jp-21', 'B07PHPXHQS'],
    ['https://www.amazon.es/gp/product/b0bdhwdr12?th=1', 'B0BDHWDR12'],
    ['https://www.amazon.es/gp/aw/d/B09B8YWXDF', 'B09B8YWXDF'],
    ['https://www.amazon.es/s?k=teclado', null],
  ])('%s → %s', (url, asin) => expect(extractAsin(url)).toBe(asin))
})

describe('isAmazonUrl', () => {
  it('aceita domínios Amazon', () => {
    for (const u of ['https://amzn.eu/d/abc', 'https://amzn.to/3xyz', 'https://www.amazon.es/dp/B07BR5TZMX', 'https://link.amazon/B07BR5TzM', 'https://a.co/d/x', 'https://amzlinks.in/B07BR5TzM'])
      expect(isAmazonUrl(u)).toBe(true)
  })
  it('rejeita outros domínios e esquemas', () => {
    for (const u of ['https://evil.com/amazon.es', 'https://amazon.es.evil.com', 'javascript:alert(1)', 'file:///etc/passwd', 'not a url'])
      expect(isAmazonUrl(u)).toBe(false)
  })
})

describe('parsePrice', () => {
  it.each([
    ['29,99 €', 29.99],
    ['1.234,56€', 1234.56],
    ['€1,234.56', 1234.56],
    ['19.90', 19.9],
    ['', null],
  ])('%s → %s', (t, n) => expect(parsePrice(t)).toBe(n))
})

describe('parseRating', () => {
  it('lê formatos ES/EN', () => {
    expect(parseRating('4,5 de 5 estrellas')).toBe(4.5)
    expect(parseRating('4.7 out of 5 stars')).toBe(4.7)
    expect(parseRating('')).toBeNull()
  })
})

describe('parseProductHtml', () => {
  const html = `<html><head>
    <title>Amazon.es: Echo Dot (5.ª generación) : Amazon.es: Dispositivos Amazon</title>
    <meta property="og:image" content="https://m.media-amazon.com/images/I/og.jpg">
    <link rel="canonical" href="https://www.amazon.es/Echo-Dot/dp/B09B8YWXDF">
  </head><body>
    <span id="productTitle">   Echo Dot (5.ª generación) | Altavoz inteligente   </span>
    <img id="landingImage" src="small.jpg" data-old-hires="https://m.media-amazon.com/images/I/big.jpg"
      data-a-dynamic-image='{"https://x/1.jpg":[100,100]}'>
    <div id="corePrice_feature_div"><span class="a-price"><span class="a-offscreen">34,99 €</span></span></div>
    <span class="basisPrice"><span class="a-offscreen">64,99 €</span></span>
    <span id="acrPopover" title="4,7 de 5 estrellas"></span>
  </body></html>`

  it('extrai título, imagem, preços, avaliação e ASIN', () => {
    const p = parseProductHtml(html, 'https://www.amazon.es/dp/B09B8YWXDF?tag=jp-21')
    expect(p).toMatchObject({
      asin: 'B09B8YWXDF',
      title: 'Echo Dot (5.ª generación) | Altavoz inteligente',
      image_url: 'https://m.media-amazon.com/images/I/big.jpg',
      price: 34.99,
      old_price: 64.99,
      rating: 4.7,
      missing: [],
    })
  })

  it('usa og: e canonical como fallback e indica o que falta', () => {
    const p = parseProductHtml(
      `<html><head><meta property="og:title" content="Amazon.es: Livro X"><meta property="og:image" content="https://i/x.jpg">
       <link rel="canonical" href="https://www.amazon.es/dp/8401027478"></head><body></body></html>`,
      'https://www.amazon.es/some/redirect',
    )
    expect(p.title).toBe('Livro X')
    expect(p.image_url).toBe('https://i/x.jpg')
    expect(p.asin).toBe('8401027478')
    expect(p.missing).toEqual(['price'])
  })
})
