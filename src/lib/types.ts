export interface Category {
  id: string
  name: string
  slug: string
  icon: string | null
  image_url: string | null
  sort_order: number
}

export interface Product {
  id: string
  slug: string
  asin: string | null
  title: string
  image_url: string | null
  price: number | null
  old_price: number | null
  currency: string
  rating: number | null
  affiliate_url: string
  final_url: string | null
  category_id: string | null
  featured: boolean
  badge: string | null
  description: string | null
  active: boolean
  created_at: string
  updated_at: string
}

export type ProductInput = Omit<Product, 'id' | 'created_at' | 'updated_at'>

export interface ProductPreview {
  asin: string | null
  title: string | null
  image_url: string | null
  price: number | null
  old_price: number | null
  rating: number | null
  final_url: string | null
  missing: string[]
}
