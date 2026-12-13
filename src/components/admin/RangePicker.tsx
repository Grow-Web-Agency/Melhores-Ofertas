import { RANGES } from '../../lib/range'

export function RangePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="inline-flex rounded-md border border-gray-300 bg-white p-0.5 text-sm shadow-sm" role="group" aria-label="Período">
      {RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          onClick={() => onChange(r.key)}
          aria-pressed={value === r.key}
          className={`rounded px-3 py-1 ${value === r.key ? 'bg-az-dark text-white' : 'text-gray-700 hover:bg-gray-100'}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}
