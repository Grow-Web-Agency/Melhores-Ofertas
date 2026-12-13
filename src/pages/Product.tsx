import { ChevronRight, ShieldCheck, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { BuyButton } from '../components/product/BuyButton'
import { Price } from '../components/product/Price'
import { ProductImage } from '../components/product/ProductCard'
import { ProductRow } from '../components/product/ProductRow'
import { Stars } from '../components/product/Stars'
import { useCategories, useProduct, useProducts } from '../lib/queries'
import NotFound from './NotFound'
import { Seo } from './Seo'

export default function ProductPage() {
  const { slug } = useParams()
  const { data: product, isLoading } = useProduct(slug)
  const { data: categories } = useCategories()
  const related = useProducts({ categoryId: product?.category_id ?? undefined, limit: 13, enabled: Boolean(product?.category_id) })

  if (isLoading) {
    return <div className="m-5 h-[500px] animate-pulse bg-white" />
  }
  if (!product) return <NotFound />

  const category = categories?.find((c) => c.id === product.category_id)

  return (
    <div className="space-y-5 px-3 py-4 md:px-5">
      <Seo title={product.title} description={product.description ?? product.title} image={product.image_url} type="product" />
      <nav className="flex items-center gap-1 text-xs text-gray-600" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">Início</Link>
        {category && (
          <>
            <ChevronRight size={12} />
            <Link to={`/categoria/${category.slug}`} className="hover:underline">{category.name}</Link>
          </>
        )}
      </nav>

      <article className="grid gap-8 bg-white p-5 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_280px] md:p-8">
        <div className="flex items-start justify-center">
          <div className="flex aspect-square w-full max-w-[480px] items-center justify-center">
            <ProductImage src={product.image_url} alt={product.title} className="h-full w-full" />
          </div>
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl font-normal leading-snug">{product.title}</h1>
          <Stars value={product.rating} size={16} />
          <hr />
          {product.badge && (
            <span className="inline-block rounded-sm bg-[#cc0c39] px-2 py-0.5 text-xs font-semibold text-white">{product.badge}</span>
          )}
          <Price price={product.price} oldPrice={product.old_price} currency={product.currency} large />
          <p className="text-xs text-gray-600">Preço indicativo; pode variar. Confirma na Amazon.</p>
          {product.description && (
            <>
              <hr />
              <h2 className="font-bold">Porque recomendamos</h2>
              <div className="whitespace-pre-line text-sm leading-relaxed">{product.description}</div>
            </>
          )}
        </div>

        <aside className="h-fit space-y-3 rounded-lg border border-gray-300 p-4">
          <Price price={product.price} oldPrice={null} currency={product.currency} />
          <BuyButton slug={product.slug} large className="w-full" />
          <ul className="space-y-2 pt-2 text-xs text-gray-700">
            <li className="flex items-center gap-2"><Truck size={16} className="text-az-link" /> Envio e devoluções pela Amazon</li>
            <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-az-link" /> Compra segura na Amazon.es</li>
          </ul>
        </aside>
      </article>

      <ProductRow
        title="Também poderás gostar"
        products={related.data?.filter((p) => p.id !== product.id).slice(0, 12)}
        moreHref={category ? `/categoria/${category.slug}` : undefined}
      />
    </div>
  )
}
