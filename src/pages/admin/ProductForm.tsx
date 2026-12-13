import { ArrowLeft, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ClicksLineChart } from '../../components/admin/Charts'
import { RangePicker } from '../../components/admin/RangePicker'
import { rangeFromDays } from '../../lib/range'
import { Button, Card, Field, Input, Select, Textarea } from '../../components/admin/ui'
import { ProductCard } from '../../components/product/ProductCard'
import { formatNumber, slugify } from '../../lib/format'
import { fetchPreview, useAdminProduct, useCategories, useClicksByDay, useSaveProduct } from '../../lib/queries'
import type { Product, ProductInput } from '../../lib/types'

const EMPTY: ProductInput = {
  slug: '',
  asin: null,
  title: '',
  image_url: null,
  price: null,
  old_price: null,
  currency: 'EUR',
  rating: null,
  affiliate_url: '',
  final_url: null,
  category_id: null,
  featured: false,
  badge: null,
  description: null,
  active: true,
}

const toNum = (v: string): number | null => {
  if (!v.trim()) return null
  const n = Number.parseFloat(v.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

export default function ProductForm() {
  const { id } = useParams()
  const existing = useAdminProduct(id)
  if (id && existing.isLoading) return <p className="text-gray-500">A carregar…</p>
  if (id && (existing.error || !existing.data)) return <p className="text-red-700">Produto não encontrado.</p>
  return <ProductEditor key={id ?? 'new'} id={id} initial={existing.data} />
}

function toInput(p: Product): ProductInput {
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = p
  return rest
}

function ProductEditor({ id, initial }: { id?: string; initial?: Product }) {
  const isNew = !id
  const navigate = useNavigate()
  const { data: categories } = useCategories()
  const save = useSaveProduct()

  const [form, setForm] = useState<ProductInput>(() => (initial ? toInput(initial) : EMPTY))
  const [slugTouched, setSlugTouched] = useState(Boolean(initial))
  const [previewState, setPreviewState] = useState<{ loading: boolean; message: string | null; ok: boolean }>({
    loading: false,
    message: null,
    ok: false,
  })
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) =>
    setForm((f) => {
      const next = { ...f, [key]: value }
      if (key === 'title' && !slugTouched) next.slug = slugify(String(value))
      return next
    })

  const generatePreview = async () => {
    if (!form.affiliate_url.trim()) return
    setPreviewState({ loading: true, message: null, ok: false })
    try {
      const p = await fetchPreview(form.affiliate_url.trim())
      setForm((f) => {
        const title = p.title ?? f.title
        return {
          ...f,
          asin: p.asin ?? f.asin,
          title,
          slug: slugTouched ? f.slug : slugify(title),
          image_url: p.image_url ?? f.image_url,
          price: p.price ?? f.price,
          old_price: p.old_price ?? f.old_price,
          rating: p.rating ?? f.rating,
          final_url: p.final_url ?? f.final_url,
        }
      })
      const labels: Record<string, string> = { title: 'título', image_url: 'imagem', price: 'preço' }
      setPreviewState({
        loading: false,
        ok: p.missing.length === 0,
        message: p.missing.length
          ? `Prévia parcial${p.asin ? ` (ASIN ${p.asin})` : ''}. Preenche à mão: ${p.missing.map((m) => labels[m] ?? m).join(', ')}.`
          : 'Prévia gerada. Revê os dados antes de guardar.',
      })
    } catch (err) {
      setPreviewState({ loading: false, ok: false, message: err instanceof Error ? err.message : 'Falha ao gerar a prévia' })
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.title.trim() || !form.affiliate_url.trim()) {
      setError('Título e link de afiliado são obrigatórios.')
      return
    }
    const input: ProductInput = { ...form, title: form.title.trim(), slug: form.slug || slugify(form.title) }
    try {
      const saved = await save.mutateAsync({ id, input })
      navigate(isNew ? '/admin/produtos' : `/admin/produtos/${saved.id}`, { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao guardar'
      setError(msg.includes('duplicate key') && msg.includes('slug') ? 'Já existe um produto com este slug. Altera-o.' : msg)
    }
  }

  const previewProduct: Product = useMemo(
    () => ({ ...form, id: 'preview', created_at: '', updated_at: '', title: form.title || 'Título do produto', slug: form.slug || 'preview' }),
    [form],
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/admin/produtos" className="rounded p-1 hover:bg-gray-200" aria-label="Voltar">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-semibold">{isNew ? 'Novo produto' : 'Editar produto'}</h1>
      </div>

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Card title="1. Link de afiliado">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="url"
                required
                placeholder="https://amzn.eu/d/B07BR5TzM"
                value={form.affiliate_url}
                onChange={(e) => set('affiliate_url', e.target.value)}
                onBlur={() => isNew && !form.title && form.affiliate_url && generatePreview()}
              />
              <Button variant="secondary" className="shrink-0 whitespace-nowrap" onClick={generatePreview} disabled={previewState.loading || !form.affiliate_url}>
                {previewState.loading ? <Loader2 size={16} className="animate-spin" /> : isNew ? <Sparkles size={16} /> : <RefreshCw size={16} />}
                {isNew ? 'Gerar prévia' : 'Atualizar prévia'}
              </Button>
            </div>
            {previewState.message && (
              <p className={`mt-2 text-sm ${previewState.ok ? 'text-green-700' : 'text-amber-700'}`} role="status">
                {previewState.message}
              </p>
            )}
            <p className="mt-2 text-xs text-gray-500">
              Cola o link de afiliado (link.amazon, amzn.eu, amzn.to ou amazon.es com a tua tag). O clique no site passa por /go/slug para ser contado.
            </p>
          </Card>

          <Card title="2. Dados do produto">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Título *">
                  <Input required value={form.title} onChange={(e) => set('title', e.target.value)} />
                </Field>
              </div>
              <Field label="Slug (URL)" hint={`/p/${form.slug || '…'}`}>
                <Input
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    set('slug', slugify(e.target.value))
                  }}
                />
              </Field>
              <Field label="ASIN">
                <Input value={form.asin ?? ''} onChange={(e) => set('asin', e.target.value.toUpperCase() || null)} maxLength={10} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="URL da imagem">
                  <Input type="url" value={form.image_url ?? ''} onChange={(e) => set('image_url', e.target.value || null)} />
                </Field>
              </div>
              <Field label="Preço (€)">
                <Input inputMode="decimal" value={form.price ?? ''} onChange={(e) => set('price', toNum(e.target.value))} />
              </Field>
              <Field label="Preço anterior (€)" hint="Preenche para mostrar desconto">
                <Input inputMode="decimal" value={form.old_price ?? ''} onChange={(e) => set('old_price', toNum(e.target.value))} />
              </Field>
              <Field label="Avaliação (0–5)">
                <Input inputMode="decimal" value={form.rating ?? ''} onChange={(e) => set('rating', toNum(e.target.value))} />
              </Field>
              <Field label="Categoria">
                <Select value={form.category_id ?? ''} onChange={(e) => set('category_id', e.target.value || null)}>
                  <option value="">Sem categoria</option>
                  {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Etiqueta" hint='Ex.: "Oferta", "Mais vendido"'>
                <Input value={form.badge ?? ''} onChange={(e) => set('badge', e.target.value || null)} maxLength={24} />
              </Field>
              <div className="flex items-end gap-6 pb-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="h-4 w-4 accent-az-orange" />
                  Destaque no hero
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} className="h-4 w-4 accent-az-orange" />
                  Ativo
                </label>
              </div>
              <div className="sm:col-span-2">
                <Field label="Porque recomendas (descrição)">
                  <Textarea rows={4} value={form.description ?? ''} onChange={(e) => set('description', e.target.value || null)} />
                </Field>
              </div>
            </div>
          </Card>

          {error && <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
          <div className="flex gap-3">
            <Button type="submit" disabled={save.isPending}>{save.isPending ? 'A guardar…' : 'Guardar produto'}</Button>
            <Link to="/admin/produtos"><Button variant="secondary">Cancelar</Button></Link>
          </div>
        </div>

        <div className="space-y-3 lg:sticky lg:top-8 lg:self-start">
          <p className="text-sm font-medium text-gray-600">Pré-visualização</p>
          <div className="pointer-events-none overflow-hidden rounded-lg border border-gray-200 shadow-sm">
            <ProductCard product={previewProduct} />
          </div>
        </div>
      </form>

      {!isNew && id && <ProductStats productId={id} />}
    </div>
  )
}

function ProductStats({ productId }: { productId: string }) {
  const [days, setDays] = useState('30')
  const range = useMemo(() => rangeFromDays(Number(days)), [days])
  const series = useClicksByDay(range, productId)
  const total = series.data?.reduce((s, d) => s + d.clicks, 0) ?? 0
  return (
    <Card title={`Cliques deste produto · ${formatNumber(total)}`} action={<RangePicker value={days} onChange={setDays} />}>
      <ClicksLineChart data={series.data ?? []} />
    </Card>
  )
}
