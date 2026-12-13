import { Link } from 'react-router-dom'
import { SITE_NAME } from '../../lib/site'

// oxlint-disable-next-line react/only-export-components
export { SITE_NAME }

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link
      to="/"
      className={`flex shrink-0 flex-col rounded-sm border border-transparent px-2 py-1 leading-none text-white hover:border-white ${className}`}
      aria-label={`${SITE_NAME} — início`}
    >
      <span className="text-xl font-bold tracking-tight">
        melhores<span className="text-az-orange">ofertas</span>
      </span>
      <svg viewBox="0 0 100 12" className="-mt-0.5 h-2.5 w-[132px]" aria-hidden>
        <path d="M4 3c28 10 62 10 88 0" stroke="#ff9900" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M86 1l7 2-5 6" stroke="#ff9900" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  )
}
