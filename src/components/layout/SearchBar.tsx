import { Search } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCategories } from '../../lib/queries'

export function SearchBar() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { data: categories } = useCategories()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [cat, setCat] = useState(params.get('cat') ?? '')

  const paramsKey = params.toString()
  const [lastParams, setLastParams] = useState(paramsKey)
  if (paramsKey !== lastParams) {
    setLastParams(paramsKey)
    setQ(params.get('q') ?? '')
    setCat(params.get('cat') ?? '')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const qs = new URLSearchParams()
    if (q.trim()) qs.set('q', q.trim())
    if (cat) qs.set('cat', cat)
    navigate(`/pesquisa?${qs}`)
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className="flex h-10 w-full overflow-hidden rounded-md focus-within:ring-[3px] focus-within:ring-az-orange"
    >
      <select
        value={cat}
        onChange={(e) => setCat(e.target.value)}
        aria-label="Categoria"
        className="hidden max-w-36 cursor-pointer border-r border-gray-300 bg-gray-100 px-2 text-xs text-gray-700 hover:bg-gray-200 sm:block"
      >
        <option value="">Todos</option>
        {categories?.map((c) => (
          <option key={c.id} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Pesquisar produtos recomendados"
        aria-label="Pesquisar"
        className="min-w-0 flex-1 bg-white px-3 text-[15px] text-black outline-none"
      />
      <button type="submit" aria-label="Pesquisar" className="bg-az-search px-3 text-[#333] hover:bg-[#f3a847]">
        <Search size={22} />
      </button>
    </form>
  )
}
