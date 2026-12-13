import type { VercelRequest, VercelResponse } from '@vercel/node'
import { fetchPreview, isAmazonUrl } from './_lib/amazon.js'
import { requireUser } from './_lib/auth.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await requireUser(req)
  if (!user) return res.status(401).json({ error: 'Não autenticado' })

  const url = typeof req.query.url === 'string' ? req.query.url.trim() : ''
  if (!url || !isAmazonUrl(url)) {
    return res.status(400).json({ error: 'Indica um link válido da Amazon' })
  }

  try {
    const preview = await fetchPreview(url)
    return res.status(200).json(preview)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao obter a prévia'
    return res.status(502).json({ error: message })
  }
}
