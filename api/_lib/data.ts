import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Cliente só de leitura (chave publishable + RLS) para páginas públicas, sitemap e llms.txt. */
let client: SupabaseClient | null = null
function db(): SupabaseClient {
  if (client) return client
  const env = process.env
  const url = env.SUPABASE_URL ?? env.VITE_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    env.SUPABASE_PUBLISHABLE_KEY ??
    env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Faltam SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY')
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}

export interface PublicCategory {
  id: string
  name: string
  slug: string
  sort_order: number
}

export interface PublicProduct {
  id: string
  slug: string
  asin: string | null
  title: string
  image_url: string | null
  price: number | null
  old_price: number | null
  currency: string
  rating: number | null
  category_id: string | null
  badge: string | null
  description: string | null
  featured: boolean
  created_at: string
  updated_at: string
}

const PRODUCT_COLS =
  'id,slug,asin,title,image_url,price,old_price,currency,rating,category_id,badge,description,featured,created_at,updated_at'

export async function getCategories(): Promise<PublicCategory[]> {
  const { data, error } = await db().from('categories').select('id,name,slug,sort_order').order('sort_order').order('name')
  if (error) throw error
  return data ?? []
}

export async function getProducts(opts: { categoryId?: string; onSale?: boolean; limit?: number } = {}): Promise<PublicProduct[]> {
  let q = db().from('products').select(PRODUCT_COLS).eq('active', true)
  if (opts.categoryId) q = q.eq('category_id', opts.categoryId)
  if (opts.onSale) q = q.not('old_price', 'is', null)
  q = q.order('created_at', { ascending: false }).limit(opts.limit ?? 1000)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as PublicProduct[]
}

export async function getProduct(slug: string): Promise<PublicProduct | null> {
  const { data, error } = await db().from('products').select(PRODUCT_COLS).eq('active', true).eq('slug', slug).maybeSingle()
  if (error) throw error
  return data as PublicProduct | null
}

export async function getPopular(limit = 40): Promise<PublicProduct[]> {
  const { data, error } = await db().rpc('popular_products', { p_days: 30, p_limit: limit })
  if (error) throw error
  return (data ?? []) as PublicProduct[]
}
