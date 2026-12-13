import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import { SITE_DESCRIPTION, SITE_LOCALE, SITE_NAME, SITE_TAGLINE } from '../lib/site'

/**
 * Meta tags na navegação do lado do cliente. O HTML inicial de cada página já vem
 * completo do servidor (/api/render); estas tags mantêm-no correto ao navegar.
 */
export function Seo({
  title,
  description,
  image,
  noindex = false,
  type = 'website',
}: {
  title?: string
  description?: string | null
  image?: string | null
  noindex?: boolean
  type?: 'website' | 'product'
}) {
  const { pathname } = useLocation()
  const full = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — ${SITE_TAGLINE}`
  const desc = (description ?? SITE_DESCRIPTION).replace(/\s+/g, ' ').trim().slice(0, 160)
  const canonical = `${window.location.origin}${pathname.replace(/\/+$/, '') || '/'}`
  return (
    <Helmet>
      <title>{full}</title>
      <meta name="description" content={desc} />
      <meta name="robots" content={noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'} />
      <link rel="canonical" href={canonical} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={SITE_LOCALE} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={desc} />
      <meta property="og:url" content={canonical} />
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={full} />
      <meta name="twitter:description" content={desc} />
      {image && <meta name="twitter:image" content={image} />}
    </Helmet>
  )
}
