import { Star } from 'lucide-react'

export function Stars({ value, size = 14 }: { value: number | null; size?: number }) {
  if (value == null) return null
  return (
    <div className="flex items-center gap-1" aria-label={`${value.toLocaleString('pt-PT')} de 5 estrelas`}>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, value - (i - 1)))
          return (
            <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
              <Star size={size} className="absolute text-az-orange" strokeWidth={1.5} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star size={size} className="fill-az-orange text-az-orange" strokeWidth={1.5} />
              </span>
            </span>
          )
        })}
      </div>
      <span className="text-xs text-az-link">{value.toLocaleString('pt-PT', { minimumFractionDigits: 1 })}</span>
    </div>
  )
}
