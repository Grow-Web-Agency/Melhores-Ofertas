import { Link } from 'react-router-dom'
import type { Product } from '../../lib/types'
import { BuyButton } from './BuyButton'
import { Price } from './Price'
import { Stars } from './Stars'

export function ProductImage({ src, alt, className = '' }: { src: string | null; alt: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={`object-contain mix-blend-multiply ${className}`} />
  ) : (
    <div className={`flex items-center justify-center text-xs text-gray-400 ${className}`}>Sem imagem</div>
  )
}

export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  return (
    <article className="group flex h-full flex-col bg-white p-4">
      <Link to={`/p/${product.slug}`} className="relative mb-3 block">
        {product.badge && (
          <span className="absolute left-0 top-0 z-10 rounded-sm bg-[#cc0c39] px-2 py-0.5 text-xs font-semibold text-white">
            {product.badge}
          </span>
        )}
        <div className={`flex items-center justify-center bg-[#f7f7f7] ${compact ? 'h-40' : 'h-52'}`}>
          <ProductImage
            src={product.image_url}
            alt={product.title}
            className="h-full w-full p-3 transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      </Link>
      <Link
        to={`/p/${product.slug}`}
        className="line-clamp-2 text-sm leading-snug hover:text-az-link-hover"
        title={product.title}
      >
        {product.title}
      </Link>
      <div className="mt-1">
        <Stars value={product.rating} />
      </div>
      <div className="mt-1">
        <Price price={product.price} oldPrice={product.old_price} currency={product.currency} />
      </div>
      <div className="mt-auto pt-3">
        <BuyButton slug={product.slug} className="w-full" />
      </div>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col bg-white p-4">
      <div className="mb-3 h-52 bg-gray-100" />
      <div className="mb-2 h-3 w-full rounded bg-gray-100" />
      <div className="mb-4 h-3 w-2/3 rounded bg-gray-100" />
      <div className="mb-4 h-6 w-1/3 rounded bg-gray-100" />
      <div className="mt-auto h-8 rounded-full bg-gray-100" />
    </div>
  )
}
