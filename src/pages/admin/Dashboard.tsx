import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarList, ClicksLineChart } from '../../components/admin/Charts'
import { RangePicker } from '../../components/admin/RangePicker'
import { rangeFromDays } from '../../lib/range'
import { Card, Stat } from '../../components/admin/ui'
import { ProductImage } from '../../components/product/ProductCard'
import { formatNumber } from '../../lib/format'
import { useAdminProducts, useBreakdown, useClicksByDay, useTopProducts } from '../../lib/queries'

const COUNTRY = new Intl.DisplayNames(['pt-PT'], { type: 'region' })
const DEVICE: Record<string, string> = { mobile: 'Telemóvel', desktop: 'Computador', tablet: 'Tablet' }

export default function Dashboard() {
  const [days, setDays] = useState('30')
  const range = useMemo(() => rangeFromDays(Number(days)), [days])
  const prevRange = useMemo(() => {
    const n = Number(days)
    const to = new Date(range.from.getTime() - 1)
    const from = new Date(range.from)
    from.setDate(from.getDate() - n)
    return { from, to }
  }, [range, days])

  const series = useClicksByDay(range)
  const prevSeries = useClicksByDay(prevRange)
  const top = useTopProducts(range, 10)
  const byCategory = useBreakdown(range, 'category')
  const byDevice = useBreakdown(range, 'device')
  const byCountry = useBreakdown(range, 'country')
  const byReferrer = useBreakdown(range, 'referrer')
  const products = useAdminProducts()

  const total = series.data?.reduce((s, d) => s + d.clicks, 0) ?? 0
  const prevTotal = prevSeries.data?.reduce((s, d) => s + d.clicks, 0) ?? 0
  const today = series.data?.at(-1)?.clicks ?? 0
  const delta = prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : null
  const activeCount = products.data?.filter((p) => p.active).length ?? 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <RangePicker value={days} onChange={setDays} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Cliques hoje" value={formatNumber(today)} />
        <Stat
          label="Cliques no período"
          value={formatNumber(total)}
          sub={delta == null ? 'sem período anterior para comparar' : `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% vs. período anterior`}
        />
        <Stat label="Média diária" value={formatNumber(Math.round((total / Number(days)) * 10) / 10)} />
        <Stat label="Produtos ativos" value={formatNumber(activeCount)} sub={`${products.data?.length ?? 0} no total`} />
      </div>

      <Card title="Cliques por dia">
        {series.isLoading ? <div className="h-72 animate-pulse rounded bg-gray-100" /> : <ClicksLineChart data={series.data ?? []} />}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Top produtos">
          {top.data?.length ? (
            <ol className="divide-y divide-gray-100">
              {top.data.map((p, i) => (
                <li key={p.product_id} className="flex items-center gap-3 py-2">
                  <span className="w-5 text-sm tabular-nums text-gray-400">{i + 1}</span>
                  <ProductImage src={p.image_url} alt="" className="h-10 w-10 shrink-0" />
                  <Link to={`/admin/produtos/${p.product_id}`} className="line-clamp-1 flex-1 text-sm hover:text-az-link">
                    {p.title}
                  </Link>
                  <span className="text-sm font-semibold tabular-nums">{formatNumber(p.clicks)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-6 text-center text-sm text-gray-500">Ainda sem cliques neste período.</p>
          )}
        </Card>
        <Card title="Por categoria">
          <BarList data={byCategory.data ?? []} />
        </Card>
        <Card title="Origem (referrer)">
          <BarList data={byReferrer.data ?? []} />
        </Card>
        <div className="grid gap-6 sm:grid-cols-2">
          <Card title="Dispositivo">
            <BarList data={(byDevice.data ?? []).map((d) => ({ ...d, label: DEVICE[d.label] ?? d.label }))} />
          </Card>
          <Card title="País">
            <BarList
              data={(byCountry.data ?? []).map((d) => {
                let label = d.label === '??' ? 'Desconhecido' : d.label
                try {
                  if (/^[A-Z]{2}$/.test(d.label)) label = COUNTRY.of(d.label) ?? d.label
                } catch {
                  /* código inválido */
                }
                return { ...d, label }
              })}
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
