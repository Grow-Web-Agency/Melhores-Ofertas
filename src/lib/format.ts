const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' })

export function formatPrice(value: number | null | undefined, currency = 'EUR'): string {
  if (value == null) return ''
  return currency === 'EUR'
    ? eur.format(value)
    : new Intl.NumberFormat('pt-PT', { style: 'currency', currency }).format(value)
}

export function discountPercent(price: number | null, old: number | null): number | null {
  if (!price || !old || old <= price) return null
  return Math.round((1 - price / old) * 100)
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}

const num = new Intl.NumberFormat('pt-PT')
export const formatNumber = (n: number) => num.format(n)
