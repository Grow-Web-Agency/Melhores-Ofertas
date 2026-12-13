import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Category, Product, ProductInput, ProductPreview } from './types'

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

// ---------- Público ----------

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () =>
      unwrap<Category[]>(await supabase.from('categories').select('*').order('sort_order').order('name')),
    staleTime: 5 * 60_000,
  })
}

export type ProductSort = 'recent' | 'price-asc' | 'price-desc'

export function useProducts(opts: {
  categoryId?: string
  search?: string
  featured?: boolean
  onSale?: boolean
  sort?: ProductSort
  limit?: number
  enabled?: boolean
}) {
  const { enabled = true, ...filters } = opts
  return useQuery({
    queryKey: ['products', filters],
    enabled,
    queryFn: async () => {
      let q = supabase.from('products').select('*').eq('active', true)
      if (filters.categoryId) q = q.eq('category_id', filters.categoryId)
      if (filters.featured) q = q.eq('featured', true)
      if (filters.onSale) q = q.not('old_price', 'is', null)
      if (filters.search) {
        const term = filters.search.replace(/[%_,()]/g, ' ').trim()
        if (term) q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%`)
      }
      if (filters.sort === 'price-asc') q = q.order('price', { ascending: true, nullsFirst: false })
      else if (filters.sort === 'price-desc') q = q.order('price', { ascending: false, nullsFirst: false })
      else q = q.order('created_at', { ascending: false })
      if (filters.limit) q = q.limit(filters.limit)
      return unwrap<Product[]>(await q)
    },
  })
}

export function usePopularProducts(limit = 12) {
  return useQuery({
    queryKey: ['products', 'popular', limit],
    queryFn: async () => unwrap<Product[]>(await supabase.rpc('popular_products', { p_days: 30, p_limit: limit })),
  })
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    enabled: Boolean(slug),
    queryFn: async () =>
      unwrap<Product | null>(await supabase.from('products').select('*').eq('slug', slug!).maybeSingle()),
  })
}

// ---------- Admin ----------

export function useAdminProducts() {
  return useQuery({
    queryKey: ['admin', 'products'],
    queryFn: async () =>
      unwrap<Product[]>(await supabase.from('products').select('*').order('created_at', { ascending: false })),
  })
}

export function useAdminProduct(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'product', id],
    enabled: Boolean(id),
    queryFn: async () => unwrap<Product>(await supabase.from('products').select('*').eq('id', id!).single()),
  })
}

export function useProductClickCounts() {
  return useQuery({
    queryKey: ['admin', 'click-counts'],
    queryFn: async () => {
      const rows = unwrap<{ product_id: string; clicks: number }[]>(await supabase.rpc('product_click_counts'))
      return new Map(rows.map((r) => [r.product_id, Number(r.clicks)]))
    },
  })
}

export function useSaveProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: ProductInput }) => {
      const res = id
        ? await supabase.from('products').update(input).eq('id', id).select().single()
        : await supabase.from('products').insert(input).select().single()
      return unwrap<Product>(res)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['product'] })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.from('products').delete().eq('id', id)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useToggleProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Pick<Product, 'active' | 'featured'>> }) =>
      unwrap(await supabase.from('products').update(patch).eq('id', id)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] })
      qc.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useSaveCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: Omit<Category, 'id'> }) => {
      const res = id
        ? await supabase.from('categories').update(input).eq('id', id).select().single()
        : await supabase.from('categories').insert(input).select().single()
      return unwrap<Category>(res)
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => unwrap(await supabase.from('categories').delete().eq('id', id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export async function fetchPreview(url: string): Promise<ProductPreview> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  const res = await fetch(`/api/preview?url=${encodeURIComponent(url)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  const body = (await res.json().catch(() => ({}))) as ProductPreview & { error?: string }
  if (!res.ok) throw new Error(body.error ?? `Erro ${res.status}`)
  return body
}

// ---------- Analytics ----------

export interface Range {
  from: Date
  to: Date
}

const iso = (d: Date) => d.toISOString()

export function useClicksByDay(range: Range, productId?: string) {
  return useQuery({
    queryKey: ['admin', 'clicks-by-day', iso(range.from), iso(range.to), productId],
    queryFn: async () => {
      const rows = unwrap<{ day: string; clicks: number }[]>(
        await supabase.rpc('clicks_by_day', { p_from: iso(range.from), p_to: iso(range.to), p_product: productId ?? null }),
      )
      return rows.map((r) => ({ day: r.day, clicks: Number(r.clicks) }))
    },
  })
}

export function useTopProducts(range: Range, limit = 10) {
  return useQuery({
    queryKey: ['admin', 'top-products', iso(range.from), iso(range.to), limit],
    queryFn: async () => {
      const rows = unwrap<{ product_id: string; title: string; image_url: string | null; clicks: number }[]>(
        await supabase.rpc('top_products', { p_from: iso(range.from), p_to: iso(range.to), p_limit: limit }),
      )
      return rows.map((r) => ({ ...r, clicks: Number(r.clicks) }))
    },
  })
}

export type Dimension = 'category' | 'device' | 'country' | 'referrer'

export function useBreakdown(range: Range, dim: Dimension) {
  return useQuery({
    queryKey: ['admin', 'breakdown', dim, iso(range.from), iso(range.to)],
    queryFn: async () => {
      const rows = unwrap<{ label: string; clicks: number }[]>(
        await supabase.rpc('clicks_breakdown', { p_from: iso(range.from), p_to: iso(range.to), p_dim: dim }),
      )
      return rows.map((r) => ({ label: r.label, clicks: Number(r.clicks) }))
    },
  })
}
