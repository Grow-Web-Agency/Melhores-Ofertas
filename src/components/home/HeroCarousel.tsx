import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../lib/types'
import { BuyButton } from '../product/BuyButton'
import { Price } from '../product/Price'
import { ProductImage } from '../product/ProductCard'

const GRADIENTS = [
  'from-[#a3d9ff] via-[#d6eeff]',
  'from-[#ffd6a5] via-[#ffeedd]',
  'from-[#c3f0ca] via-[#e5f8e8]',
  'from-[#e2c6ff] via-[#f1e5ff]',
  'from-[#ffc2c7] via-[#ffe3e6]',
]

const FALLBACK = (
  <div className="flex h-full flex-col items-start justify-center gap-3 px-8 md:px-16">
    <p className="text-sm font-semibold uppercase tracking-wide text-az-link">Escolhidos a dedo</p>
    <h1 className="max-w-xl text-3xl font-bold leading-tight md:text-5xl">Os melhores produtos da Amazon, num só sítio</h1>
    <p className="max-w-lg text-gray-700">Recomendações testadas e comparadas para comprares com confiança.</p>
    <Link to="/ofertas" className="mt-2 rounded-full bg-az-yellow px-6 py-2.5 font-medium hover:bg-az-yellow-hover">
      Ver ofertas
    </Link>
  </div>
)

export function HeroCarousel({ products }: { products?: Product[] }) {
  const slides = products ?? []
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = slides.length

  const go = useCallback((dir: number) => setIndex((i) => (i + dir + count) % count), [count])

  useEffect(() => {
    if (count < 2 || paused) return
    const t = setInterval(() => go(1), 6000)
    return () => clearInterval(t)
  }, [count, paused, go])

  return (
    <section
      className="relative h-[340px] overflow-hidden md:h-[500px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carrossel"
    >
      {count === 0 ? (
        <div className={`h-full bg-gradient-to-b ${GRADIENTS[0]} to-az-bg`}>{FALLBACK}</div>
      ) : (
        slides.map((p, i) => (
          <div
            key={p.id}
            className={`absolute inset-0 bg-gradient-to-b ${GRADIENTS[i % GRADIENTS.length]} to-az-bg transition-opacity duration-700 ${
              i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            aria-hidden={i !== index}
            inert={i !== index}
          >
            <div className="mx-auto flex h-full max-w-6xl items-start gap-4 px-6 pt-6 md:px-16 md:pt-12">
              <div className="flex flex-1 flex-col items-start gap-2 md:gap-3">
                <span className="rounded-sm bg-[#cc0c39] px-2 py-0.5 text-xs font-semibold text-white">
                  {p.badge || 'Destaque'}
                </span>
                <Link to={`/p/${p.slug}`} className="line-clamp-3 text-xl font-bold leading-tight hover:underline md:text-4xl">
                  {p.title}
                </Link>
                <Price price={p.price} oldPrice={p.old_price} currency={p.currency} large />
                <BuyButton slug={p.slug} large className="mt-1" />
              </div>
              <Link to={`/p/${p.slug}`} className="hidden h-[150px] w-[150px] shrink-0 sm:block md:h-[240px] md:w-[240px]" tabIndex={-1}>
                <ProductImage src={p.image_url} alt="" className="h-full w-full drop-shadow-xl" />
              </Link>
            </div>
          </div>
        ))
      )}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Destaque anterior"
            className="absolute left-0 top-0 hidden h-[60%] w-16 items-center justify-center text-gray-700 hover:text-black focus-visible:outline-2 focus-visible:outline-az-link md:flex"
          >
            <ChevronLeft size={44} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Destaque seguinte"
            className="absolute right-0 top-0 hidden h-[60%] w-16 items-center justify-center text-gray-700 hover:text-black focus-visible:outline-2 focus-visible:outline-az-link md:flex"
          >
            <ChevronRight size={44} strokeWidth={1.5} />
          </button>
          <div className="absolute bottom-[88px] left-1/2 flex -translate-x-1/2 gap-2 md:bottom-[204px]">
            {slides.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ir para destaque ${i + 1}`}
                aria-current={i === index}
                className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-gray-800' : 'w-2 bg-gray-400'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
