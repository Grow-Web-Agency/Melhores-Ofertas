import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { CategoryIcon } from '../../components/CategoryIcon'
import { CATEGORY_ICONS } from '../../lib/categoryIcons'
import { Button, Card, Field, Input } from '../../components/admin/ui'
import { slugify } from '../../lib/format'
import { useCategories, useDeleteCategory, useSaveCategory } from '../../lib/queries'
import type { Category } from '../../lib/types'

type Draft = Omit<Category, 'id'>
const EMPTY: Draft = { name: '', slug: '', icon: 'tag', image_url: null, sort_order: 0 }

export default function Categories() {
  const { data: categories, isLoading } = useCategories()
  const save = useSaveCategory()
  const del = useDeleteCategory()
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [error, setError] = useState<string | null>(null)

  const startEdit = (c: Category) => {
    setEditing(c.id)
    const { id: _id, ...rest } = c
    setDraft(rest)
  }
  const reset = () => {
    setEditing(null)
    setDraft(EMPTY)
    setError(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const input = {
      ...draft,
      slug: draft.slug || slugify(draft.name),
      sort_order: editing ? draft.sort_order : (categories?.length ?? 0) + 1,
    }
    try {
      await save.mutateAsync({ id: editing ?? undefined, input })
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar')
    }
  }

  const move = async (index: number, dir: -1 | 1) => {
    if (!categories) return
    const target = index + dir
    if (target < 0 || target >= categories.length) return
    const order = [...categories]
    ;[order[index], order[target]] = [order[target], order[index]]
    // renumera 1..n e grava só as que mudaram
    await Promise.all(
      order.map(({ id, ...rest }, i) =>
        rest.sort_order === i + 1 ? null : save.mutateAsync({ id, input: { ...rest, sort_order: i + 1 } }),
      ),
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Categorias</h1>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          {isLoading ? (
            <p className="text-gray-500">A carregar…</p>
          ) : !categories?.length ? (
            <p className="text-gray-500">Ainda não há categorias.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {categories.map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gray-100 text-gray-600">
                    <CategoryIcon name={c.icon} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-gray-500">/categoria/{c.slug}</p>
                  </div>
                  <button type="button" className="rounded p-1.5 hover:bg-gray-100 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir">
                    <ArrowUp size={16} />
                  </button>
                  <button type="button" className="rounded p-1.5 hover:bg-gray-100 disabled:opacity-30" disabled={i === categories.length - 1} onClick={() => move(i, 1)} aria-label="Descer">
                    <ArrowDown size={16} />
                  </button>
                  <button type="button" className="rounded p-1.5 hover:bg-gray-100" onClick={() => startEdit(c)} aria-label="Editar">
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    aria-label="Apagar"
                    onClick={() => confirm(`Apagar a categoria "${c.name}"? Os produtos ficam sem categoria.`) && del.mutate(c.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={editing ? 'Editar categoria' : 'Nova categoria'}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Nome *">
              <Input
                required
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value, slug: editing ? d.slug : slugify(e.target.value) }))}
              />
            </Field>
            <Field label="Slug">
              <Input value={draft.slug} onChange={(e) => setDraft((d) => ({ ...d, slug: slugify(e.target.value) }))} />
            </Field>
            <Field label="Ícone">
              <div className="grid grid-cols-8 gap-1">
                {Object.keys(CATEGORY_ICONS).map((name) => (
                  <button
                    key={name}
                    type="button"
                    title={name}
                    aria-label={name}
                    aria-pressed={draft.icon === name}
                    onClick={() => setDraft((d) => ({ ...d, icon: name }))}
                    className={`flex h-9 items-center justify-center rounded-md border ${
                      draft.icon === name ? 'border-az-orange bg-orange-50 text-az-orange' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <CategoryIcon name={name} size={16} />
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Imagem do cartão (opcional)" hint="Se vazio, mostra até 4 produtos da categoria">
              <Input type="url" value={draft.image_url ?? ''} onChange={(e) => setDraft((d) => ({ ...d, image_url: e.target.value || null }))} />
            </Field>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" disabled={save.isPending}>{editing ? 'Guardar' : 'Adicionar'}</Button>
              {editing && <Button variant="secondary" onClick={reset}>Cancelar</Button>}
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
