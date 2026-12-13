import { discountPercent, formatPrice } from '../../lib/format'

export function Price({
  price,
  oldPrice,
  currency = 'EUR',
  large = false,
}: {
  price: number | null
  oldPrice?: number | null
  currency?: string
  large?: boolean
}) {
  if (price == null) return <span className="text-sm text-az-link">Ver preço na Amazon</span>
  const [int, dec] = formatPrice(price, currency).replace(/\s?€/, '').split(',')
  const pct = discountPercent(price, oldPrice ?? null)
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      {pct && <span className={`${large ? 'text-2xl' : 'text-lg'} font-light text-az-price`}>-{pct}%</span>}
      <span className="flex items-start leading-none">
        <span className={large ? 'text-3xl' : 'text-2xl'}>{int}</span>
        <span className={`${large ? 'text-sm' : 'text-xs'} mt-0.5`}>,{dec ?? '00'} €</span>
      </span>
      {oldPrice && pct && (
        <span className="text-xs text-gray-600">
          PVP: <s>{formatPrice(oldPrice, currency)}</s>
        </span>
      )}
    </div>
  )
}
