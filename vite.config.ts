import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Em `npm run dev`, executa as funções de /api (formato Vercel) dentro do Vite.
 * Em produção, a Vercel trata disto sozinha (ver vercel.json).
 */
function vercelApiDev(): Plugin {
  return {
    name: 'vercel-api-dev',
    apply: 'serve',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''))
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        let file: string | null = null
        const query: Record<string, string> = Object.fromEntries(url.searchParams)
        const go = url.pathname.match(/^\/(?:api\/)?go\/([^/]+)$/)
        if (go) {
          file = '/api/go/[slug].ts'
          query.slug = decodeURIComponent(go[1])
        } else if (url.pathname === '/api/preview') {
          file = '/api/preview.ts'
        } else if (url.pathname === '/robots.txt') {
          file = '/api/robots.ts'
        } else if (url.pathname === '/sitemap.xml') {
          file = '/api/sitemap.ts'
        } else if (url.pathname === '/llms.txt' || url.pathname === '/llms-full.txt') {
          file = '/api/llms.ts'
          if (url.pathname === '/llms-full.txt') query.full = '1'
        } else if (url.pathname === '/api/render') {
          file = '/api/render.ts' // em dev: /api/render?path=/p/slug mostra o HTML que os bots recebem
        }
        if (!file) return next()

        const vres = Object.assign(res, {
          status(code: number) {
            res.statusCode = code
            return vres
          },
          send(body: string) {
            res.end(body)
            return vres
          },
          json(body: unknown) {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(body))
            return vres
          },
        })
        try {
          const mod = await server.ssrLoadModule(file)
          await mod.default(Object.assign(req, { query }), vres)
        } catch (err) {
          server.config.logger.error(String(err))
          if (!res.headersSent) vres.status(500).json({ error: 'Erro interno' })
        }
      })
    },
  }
}

/**
 * Em produção o HTML base chama-se _app.html: assim "/" não é servido como ficheiro
 * estático e passa pela função /api/render (SEO). O /admin usa _app.html diretamente.
 */
function renameAppHtml(): Plugin {
  let outDir = 'dist'
  return {
    name: 'rename-app-html',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    async closeBundle() {
      await rename(`${outDir}/index.html`, `${outDir}/_app.html`)
      // Embute o HTML na função /api/render (referências aos assets deste build, sem fetch)
      const html = await readFile(`${outDir}/_app.html`, 'utf8')
      await writeFile(
        'api/_generated/app-html.ts',
        `// Gerado por vite.config.ts (renameAppHtml) em cada \`vite build\`. Em dev fica vazio.\nexport const APP_HTML = ${JSON.stringify(html)}\n`,
      )
    },
  }
}

export default defineConfig({
  // NEXT_PUBLIC_* é o prefixo que a integração Supabase da Vercel cria (valores públicos)
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [react(), tailwindcss(), vercelApiDev(), renameAppHtml()],
})
