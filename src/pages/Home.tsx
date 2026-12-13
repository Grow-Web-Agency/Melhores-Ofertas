import { CategoryCards } from '../components/home/CategoryCards'
import { HeroCarousel } from '../components/home/HeroCarousel'
import { ProductRow } from '../components/product/ProductRow'
import { usePopularProducts, useCategories, useProducts } from '../lib/queries'
import { Seo } from './Seo'

export default function Home() {
  const featured = useProducts({ featured: true, limit: 6 })
  const categories = useCategories()
  const all = useProducts({ limit: 300 })
  const popular = usePopularProducts(12)
  const onSale = useProducts({ onSale: true, limit: 12 })

  const cats = categories.data ?? []
  const products = all.data ?? []

  return (
    <>
      <Seo />
      <HeroCarousel products={featured.data} />
      <div className="relative z-10 -mt-20 space-y-5 px-3 md:-mt-48 md:px-5">
        {cats.length > 0 && <CategoryCards categories={cats.slice(0, 8)} products={products} />}
        <ProductRow title="Os mais clicados" products={popular.data} loading={popular.isLoading} moreHref="/mais-clicados" />
        <ProductRow title="Ofertas do momento" products={onSale.data} loading={onSale.isLoading} moreHref="/ofertas" />
        <ProductRow title="Novidades" products={products.slice(0, 12)} loading={all.isLoading} />
        {cats.slice(0, 4).map((c) => {
          const items = products.filter((p) => p.category_id === c.id)
          return items.length >= 3 ? (
            <ProductRow key={c.id} title={`Recomendados em ${c.name}`} products={items.slice(0, 12)} moreHref={`/categoria/${c.slug}`} />
          ) : null
        })}
      </div>
    </>
  )
}
