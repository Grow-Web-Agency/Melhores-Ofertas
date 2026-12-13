import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../lib/types'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

export function ProductRow({
  title,
  products,
  loading,
  moreHref,
}: {
  title: string
  products?: Product[]
  loading?: boolean
  moreHref?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' })

  if (!loading && !products?.length) return null

  return (
    <section className="bg-white px-4 py-5">
      <div className="mb-3 flex items-baseline gap-4">
        <h2 className="text-xl font-bold">{title}</h2>
        {moreHref && (
          <Link to={moreHref} className="text-sm text-az-link hover:text-az-link-hover hover:underline">
            Ver mais
          </Link>
        )}
      </div>
      <div className="group/row relative">
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => scroll(-1)}
          className="absolute left-0 top-1/2 z-10 hidden h-24 -translate-y-1/2 items-center rounded-r bg-white/90 px-1 shadow-md group-hover/row:flex"
        >
          <ChevronLeft />
        </button>
        <div ref={ref} className="no-scrollbar flex snap-x gap-3 overflow-x-auto scroll-smooth">
          {loading
            ? Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="w-48 shrink-0 sm:w-56">
                  <ProductCardSkeleton />
                </div>
              ))
            : products!.map((p) => (
                <div key={p.id} className="w-48 shrink-0 snap-start border border-gray-100 sm:w-56">
                  <ProductCard product={p} compact />
                </div>
              ))}
        </div>
        <button
          type="button"
          aria-label="Seguinte"
          onClick={() => scroll(1)}
          className="absolute right-0 top-1/2 z-10 hidden h-24 -translate-y-1/2 items-center rounded-l bg-white/90 px-1 shadow-md group-hover/row:flex"
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}
