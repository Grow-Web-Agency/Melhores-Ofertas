import { Link } from 'react-router-dom'
import type { Category, Product } from '../../lib/types'
import { CategoryIcon } from '../CategoryIcon'
import { ProductImage } from '../product/ProductCard'

export function CategoryCards({ categories, products }: { categories: Category[]; products: Product[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {categories.map((c) => {
        const items = products.filter((p) => p.category_id === c.id).slice(0, 4)
        return (
          <section key={c.id} className="flex flex-col bg-white p-5">
            <h2 className="mb-3 text-xl font-bold">{c.name}</h2>
            {c.image_url ? (
              <Link to={`/categoria/${c.slug}`} className="block aspect-square overflow-hidden">
                <img src={c.image_url} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
              </Link>
            ) : items.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {items.map((p) => (
                  <Link key={p.id} to={`/p/${p.slug}`} className="group block">
                    <div className="flex aspect-square items-center justify-center bg-[#f7f7f7]">
                      <ProductImage src={p.image_url} alt={p.title} className="h-full w-full p-2 group-hover:scale-105 transition-transform" />
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-gray-700">{p.title}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <Link
                to={`/categoria/${c.slug}`}
                className="flex aspect-square items-center justify-center bg-[#f7f7f7] text-gray-400"
              >
                <CategoryIcon name={c.icon} size={72} />
              </Link>
            )}
            <Link
              to={`/categoria/${c.slug}`}
              className="mt-auto pt-4 text-sm text-az-link hover:text-az-link-hover hover:underline"
            >
              Ver tudo
            </Link>
          </section>
        )
      })}
    </div>
  )
}
