import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNumber } from '../../lib/format'

const SERIES = '#e47911' // laranja (série única)
const fmtDay = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' })

export function ClicksLineChart({ data }: { data: { day: string; clicks: number }[] }) {
  if (!data.length) return <p className="py-12 text-center text-sm text-gray-500">Sem dados no período.</p>
  return (
    <div className="h-72" role="img" aria-label="Cliques por dia">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#e5e7eb" vertical={false} />
          <XAxis dataKey="day" tickFormatter={fmtDay} tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ stroke: '#9ca3af', strokeDasharray: '3 3' }}
            labelFormatter={(d) => new Date(`${d}T00:00:00`).toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric', month: 'long' })}
            formatter={(v) => [formatNumber(Number(v)), 'Cliques']}
            contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 }}
          />
          <Line type="monotone" dataKey="clicks" stroke={SERIES} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Barras horizontais em HTML (rótulo + valor sempre visíveis, acessível sem cor). */
export function BarList({ data, empty = 'Sem dados.' }: { data: { label: string; clicks: number }[]; empty?: string }) {
  if (!data.length) return <p className="py-6 text-center text-sm text-gray-500">{empty}</p>
  const max = Math.max(...data.map((d) => d.clicks), 1)
  const total = data.reduce((s, d) => s + d.clicks, 0)
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label}: ${formatNumber(d.clicks)} cliques (${Math.round((d.clicks / total) * 100)}%)`}>
          <div className="mb-0.5 flex justify-between gap-3 text-sm">
            <span className="truncate">{d.label}</span>
            <span className="shrink-0 tabular-nums text-gray-600">
              {formatNumber(d.clicks)} <span className="text-xs text-gray-400">· {Math.round((d.clicks / total) * 100)}%</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-[#e47911] transition-all group-hover:bg-[#c45500]" style={{ width: `${(d.clicks / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
