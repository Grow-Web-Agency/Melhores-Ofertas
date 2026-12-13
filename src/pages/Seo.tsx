import { Helmet } from 'react-helmet-async'
import { SITE_NAME } from '../components/layout/Logo'

export function Seo({ title, description, image }: { title?: string; description?: string; image?: string | null }) {
  const full = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Recomendações Amazon`
  return (
    <Helmet>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      {image && <meta property="og:image" content={image} />}
      <meta property="og:type" content="website" />
    </Helmet>
  )
}
