const KEY = 'mo_visit_src'

interface VisitSource {
  ref?: string
  utm_source?: string
}

/** Guarda a origem da visita (1ª página) para atribuir os cliques no /go. */
export function captureVisitSource() {
  if (sessionStorage.getItem(KEY)) return
  const src: VisitSource = {}
  const params = new URLSearchParams(location.search)
  const utm = params.get('utm_source')
  if (utm) src.utm_source = utm.slice(0, 64)
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '')
      if (host !== location.hostname.replace(/^www\./, '')) src.ref = host
    }
  } catch {
    /* ignore */
  }
  sessionStorage.setItem(KEY, JSON.stringify(src))
}

export function goUrl(slug: string): string {
  let src: VisitSource = {}
  try {
    src = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as VisitSource
  } catch {
    /* ignore */
  }
  const qs = new URLSearchParams()
  if (src.ref) qs.set('ref', src.ref)
  if (src.utm_source) qs.set('utm_source', src.utm_source)
  const q = qs.toString()
  return `/go/${encodeURIComponent(slug)}${q ? `?${q}` : ''}`
}
