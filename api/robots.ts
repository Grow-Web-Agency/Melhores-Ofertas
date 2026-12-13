import type { VercelRequest, VercelResponse } from '@vercel/node'
import { isIndexable, siteUrl } from './_lib/site.js'

// Crawlers de IA explicitamente autorizados (pesquisa e assistentes)
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'Bingbot', 'DuckAssistBot', 'meta-externalagent', 'MistralAI-User',
]

const PRIVATE = ['/admin', '/api/', '/go/', '/pesquisa']

export default function handler(req: VercelRequest, res: VercelResponse) {
  const base = siteUrl(req)
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400')

  if (!isIndexable(req)) {
    return res.status(200).send('# Ambiente de pré-visualização: não indexar\nUser-agent: *\nDisallow: /\n')
  }

  const disallow = PRIVATE.map((p) => `Disallow: ${p}`).join('\n')
  const body = [
    `# ${base}`,
    '# Conteúdo para assistentes de IA: /llms.txt e /llms-full.txt',
    '',
    'User-agent: *',
    'Allow: /',
    disallow,
    '',
    ...AI_BOTS.map((b) => `User-agent: ${b}`),
    'Allow: /',
    'Allow: /llms.txt',
    'Allow: /llms-full.txt',
    disallow,
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
  return res.status(200).send(body)
}
