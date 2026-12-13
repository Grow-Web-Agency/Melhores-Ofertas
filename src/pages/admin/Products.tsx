import { ExternalLink, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Input, Select, Toggle } from '../../components/admin/ui'
import { ProductImage } from '../../components/product/ProductCard'
import { formatNumber, formatPrice } from '../../lib/format'
import { useAdminProducts, useCategories, useDeleteProduct, useProductClickCounts, useToggleProduct } from '../../lib/queries'

export default function Products() {
  const products = useAdminProducts()
  const { data: categories } = useCategories()
  const { data: clicks } = useProductClickCounts()
  const toggle = useToggleProduct()
  const del = useDeleteProduct()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')

  const catName = useMemo(() => new Map(categories?.map((c) => [c.id, c.name])), [categories])
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (products.data ?? []).filter(
      (p) =>
        (!term || p.title.toLowerCase().includes(term) || p.asin?.toLowerCase().includes(term)) &&
        (!cat || p.category_id === cat) &&
        (!status || (status === 'active' ? p.active : !p.active)),
    )
  }, [products.data, q, cat, status])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Produtos</h1>
        <Link to="/admin/produtos/novo">
          <Button><Plus size={16} /> Novo produto</Button>
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px_160px]">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Pesquisar por título ou ASIN" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos</option>
          <option value="active">Ativos</option>
          <option value="inactive">Inativos</option>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3 text-right">Preço</th>
              <th className="px-4 py-3 text-right">Cliques</th>
              <th className="px-4 py-3 text-center">Destaque</th>
              <th className="px-4 py-3 text-center">Ativo</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.isLoading && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-500">A carregar…</td></tr>
            )}
            {!products.isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                  Nenhum produto. <Link to="/admin/produtos/novo" className="text-az-link hover:underline">Adicionar o primeiro</Link>
                </td>
              </tr>
            )}
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-2">
                  <div className="flex items-center gap-3">
                    <ProductImage src={p.image_url} alt="" className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <Link to={`/admin/produtos/${p.id}`} className="line-clamp-1 font-medium hover:text-az-link">{p.title}</Link>
                      <p className="text-xs text-gray-500">{p.asin ?? '—'} · /{p.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2 text-gray-600">{p.category_id ? catName.get(p.category_id) : '—'}</td>
                <td className="px-4 py-2 text-right tabular-nums">{formatPrice(p.price) || '—'}</td>
                <td className="px-4 py-2 text-right font-semibold tabular-nums">{formatNumber(clicks?.get(p.id) ?? 0)}</td>
                <td className="px-4 py-2 text-center">
                  <button
                    type="button"
                    aria-label={p.featured ? 'Remover destaque' : 'Destacar'}
                    aria-pressed={p.featured}
                    onClick={() => toggle.mutate({ id: p.id, patch: { featured: !p.featured } })}
                  >
                    <Star size={18} className={p.featured ? 'fill-az-orange text-az-orange' : 'text-gray-300'} />
                  </button>
                </td>
                <td className="px-4 py-2 text-center">
                  <Toggle label="Ativo" checked={p.active} onChange={(v) => toggle.mutate({ id: p.id, patch: { active: v } })} />
                </td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">
                    <a href={`/p/${p.slug}`} target="_blank" rel="noopener" className="rounded p-2 text-gray-500 hover:bg-gray-100" aria-label="Ver no site">
                      <ExternalLink size={16} />
                    </a>
                    <Link to={`/admin/produtos/${p.id}`} className="rounded p-2 text-gray-500 hover:bg-gray-100" aria-label="Editar">
                      <Pencil size={16} />
                    </Link>
                    <button
                      type="button"
                      className="rounded p-2 text-red-600 hover:bg-red-50"
                      aria-label="Apagar"
                      onClick={() => confirm(`Apagar "${p.title}"? Os cliques associados também serão apagados.`) && del.mutate(p.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
