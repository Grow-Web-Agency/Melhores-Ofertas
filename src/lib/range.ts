import type { Range } from './queries'

export const RANGES = [
  { key: '7', label: '7 dias' },
  { key: '30', label: '30 dias' },
  { key: '90', label: '90 dias' },
  { key: '365', label: '12 meses' },
] as const

export function rangeFromDays(days: number): Range {
  const to = new Date()
  const from = new Date()
  from.setHours(0, 0, 0, 0)
  from.setDate(from.getDate() - (days - 1))
  return { from, to }
}
