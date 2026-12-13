# Melhores Ofertas — recomendações Amazon (afiliados)

Vite + React + Tailwind, com Supabase (base de dados e login) e funções serverless na Vercel.

- **Site público:** `/`, `/categoria/:slug`, `/pesquisa`, `/ofertas`, `/mais-clicados`, `/p/:slug`
- **Admin:** `/admin`. Inclui login, dashboard de cliques, produtos com prévia automática e categorias.
- **Tracking:** os botões "Ver na Amazon" apontam para `/go/:slug`. A função regista o clique (ignora bots, conta só um clique por visitante a cada 30 s e guarda o IP em hash) e redireciona para o link de afiliado.

## Desenvolvimento local

```bash
npm install
supabase start          # usa as portas 553xx (ver supabase/config.toml)
cp .env.example .env.local   # e preenche com os valores do `supabase start`
npm run dev             # o Vite também serve /api/preview e /go/:slug
```

Criar o utilizador admin local: abre o Studio (ou usa a API admin) e cria um utilizador com email e senha. O registo público está desligado.

Comandos úteis: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## Produção

1. **Supabase:**
   - Cria um projeto em supabase.com.
   - Corre `supabase link --project-ref <ref>` e depois `supabase db push`. Isto aplica a migração. O `seed.sql` com as categorias corre-se à parte, no SQL Editor.
   - Em Authentication → Providers → Email, **desliga "Allow new users to sign up"**.
   - Em Authentication → Users, cria o teu utilizador.
   - ⚠️ Qualquer utilizador autenticado é admin. Por isso é obrigatório desligar o registo público.
2. **Vercel:**
   - Importa o repositório. O framework Vite é detetado e o `vercel.json` já trata dos rewrites.
   - Define estas variáveis de ambiente: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e `IP_HASH_SALT` (uma string aleatória).

## Notas

- **Prévia do produto:** `/api/preview` segue o link (link.amazon → amzlinks.in → amazon.es) e lê título, imagem, preço e avaliação. A Amazon pode bloquear pedidos vindos dos servidores da Vercel. Nesse caso a prévia devolve só o ASIN e completas o resto à mão.
- **Preços:** os preços ficam guardados e não se atualizam sozinhos. Usa "Atualizar prévia" na edição do produto.
- **Personalização:** o nome do site está em `src/components/layout/Logo.tsx` (`SITE_NAME`) e as cores em `src/index.css`.
