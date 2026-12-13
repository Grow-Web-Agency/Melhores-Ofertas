import { useParams, useSearchParams } from 'react-router-dom'
import { CategoryIcon } from '../components/CategoryIcon'
import { ProductGrid } from '../components/product/ProductGrid'
import { type ProductSort, useCategories, usePopularProducts, useProducts } from '../lib/queries'
import NotFound from './NotFound'
import { Seo } from './Seo'

function SortSelect() {
  const [params, setParams] = useSearchParams()
  return (
    <label className="flex items-center gap-2 text-sm">
      Ordenar por:
      <select
        value={params.get('sort') ?? 'recent'}
        onChange={(e) => {
          const next = new URLSearchParams(params)
          next.set('sort', e.target.value)
          setParams(next, { replace: true })
        }}
        className="rounded-md border border-gray-300 bg-gray-100 px-2 py-1 shadow-sm"
      >
        <option value="recent">Mais recentes</option>
        <option value="price-asc">Preço: mais baixo</option>
        <option value="price-desc">Preço: mais alto</option>
      </select>
    </label>
  )
}

function ListingShell({
  title,
  subtitle,
  icon,
  children,
  showSort = true,
}: {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  children: React.ReactNode
  showSort?: boolean
}) {
  return (
    <div className="px-3 py-4 md:px-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          {icon && <span className="text-az-orange">{icon}</span>}
          <div>
            <h1 className="text-xl font-bold">{title}</h1>
            {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
          </div>
        </div>
        {showSort && <SortSelect />}
      </div>
      {children}
    </div>
  )
}

export function CategoryPage() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const { data: categories, isLoading: catLoading } = useCategories()
  const category = categories?.find((c) => c.slug === slug)
  const products = useProducts({
    categoryId: category?.id,
    sort: (params.get('sort') as ProductSort) ?? 'recent',
    enabled: Boolean(category),
  })

  if (!catLoading && !category) return <NotFound />

  return (
    <ListingShell
      title={category?.name ?? ''}
      subtitle={products.data ? `${products.data.length} produtos` : undefined}
      icon={<CategoryIcon name={category?.icon ?? null} size={28} />}
    >
      <Seo title={category?.name} description={`Os melhores produtos de ${category?.name ?? ''} na Amazon.`} />
      <ProductGrid products={products.data} loading={catLoading || products.isLoading} />
    </ListingShell>
  )
}

export function SearchPage() {
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const catSlug = params.get('cat')
  const { data: categories } = useCategories()
  const category = catSlug ? categories?.find((c) => c.slug === catSlug) : undefined
  const products = useProducts({
    search: q,
    categoryId: category?.id,
    sort: (params.get('sort') as ProductSort) ?? 'recent',
    enabled: !catSlug || Boolean(categories),
  })
  return (
    <ListingShell
      title={q ? `Resultados para "${q}"` : 'Todos os produtos'}
      subtitle={products.data ? `${products.data.length} resultados${category ? ` em ${category.name}` : ''}` : undefined}
    >
      <Seo title={q ? `Pesquisa: ${q}` : 'Pesquisa'} noindex />
      <ProductGrid products={products.data} loading={products.isLoading} />
    </ListingShell>
  )
}

export function DealsPage() {
  const [params] = useSearchParams()
  const products = useProducts({ onSale: true, sort: (params.get('sort') as ProductSort) ?? 'recent' })
  return (
    <ListingShell title="Ofertas" subtitle="Produtos com desconto face ao preço de referência">
      <Seo title="Ofertas" description="As melhores ofertas da Amazon selecionadas para ti." />
      <ProductGrid products={products.data} loading={products.isLoading} />
    </ListingShell>
  )
}

export function PopularPage() {
  const products = usePopularProducts(40)
  return (
    <ListingShell title="Mais clicados" subtitle="O que os visitantes mais procuraram nos últimos 30 dias" showSort={false}>
      <Seo title="Mais clicados" description="Os produtos recomendados mais procurados pelos visitantes nos últimos 30 dias." />
      <ProductGrid products={products.data} loading={products.isLoading} />
    </ListingShell>
  )
}
