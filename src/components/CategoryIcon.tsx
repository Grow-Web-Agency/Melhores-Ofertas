import { Tag } from 'lucide-react'
import { CATEGORY_ICONS } from '../lib/categoryIcons'

export function CategoryIcon({ name, size = 20, className }: { name: string | null; size?: number; className?: string }) {
  const Icon = (name && CATEGORY_ICONS[name]) || Tag
  return <Icon size={size} className={className} aria-hidden />
}
