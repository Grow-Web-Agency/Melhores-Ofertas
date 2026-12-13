import type { Product } from '../../lib/types'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

export function ProductGrid({ products, loading }: { products?: Product[]; loading?: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    )
  }
  if (!products?.length) {
    return <p className="bg-white p-8 text-center text-gray-600">Ainda não há produtos aqui.</p>
  }
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  )
}
