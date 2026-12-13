import { ExternalLink } from 'lucide-react'
import { goUrl } from '../../lib/tracking'

export function BuyButton({ slug, large = false, className = '' }: { slug: string; large?: boolean; className?: string }) {
  return (
    <a
      href={goUrl(slug)}
      target="_blank"
      rel="sponsored nofollow noopener"
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-az-yellow font-medium text-[#0f1111] shadow-sm transition-colors hover:bg-az-yellow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-az-link active:scale-[0.98] ${
        large ? 'px-6 py-3 text-base' : 'px-4 py-1.5 text-sm'
      } ${className}`}
    >
      Ver na Amazon <ExternalLink size={large ? 16 : 13} aria-hidden />
    </a>
  )
}
