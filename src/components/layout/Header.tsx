import { Menu, Star, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCategories } from '../../lib/queries'
import { CategoryIcon } from '../CategoryIcon'
import { Logo } from './Logo'
import { SearchBar } from './SearchBar'

export function Header() {
  const { data: categories } = useCategories()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const navKey = location.pathname + location.search
  const [lastNavKey, setLastNavKey] = useState(navKey)
  if (navKey !== lastNavKey) {
    setLastNavKey(navKey)
    setOpen(false)
  }

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-az-dark">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-2 px-2 py-2 md:flex-nowrap md:gap-4 md:px-4">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-sm border border-transparent p-1.5 text-white hover:border-white md:hidden"
            aria-label="Abrir menu"
          >
            <Menu />
          </button>
          <Logo />
          <div className="order-last w-full md:order-none md:flex-1">
            <SearchBar />
          </div>
          <Link
            to="/ofertas"
            className="ml-auto hidden shrink-0 flex-col rounded-sm border border-transparent px-2 py-1 leading-tight text-white hover:border-white md:ml-0 md:flex"
          >
            <span className="text-xs text-gray-300">As melhores</span>
            <span className="text-sm font-bold">Ofertas</span>
          </Link>
        </div>
      </div>

      <nav className="bg-az-nav text-sm text-white" aria-label="Categorias">
        <div className="no-scrollbar mx-auto flex max-w-[1500px] items-center gap-1 overflow-x-auto px-2 md:px-4">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden shrink-0 items-center gap-1 rounded-sm border border-transparent px-2 py-2 font-bold hover:border-white md:flex"
          >
            <Menu size={18} /> Todas
          </button>
          <NavItem to="/ofertas">Ofertas</NavItem>
          <NavItem to="/mais-clicados">Mais clicados</NavItem>
          {categories?.map((c) => (
            <NavItem key={c.id} to={`/categoria/${c.slug}`}>
              {c.name}
            </NavItem>
          ))}
        </div>
      </nav>

      {/* Menu lateral */}
      <div
        className={`fixed inset-0 z-50 bg-black/70 transition-opacity ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={() => setOpen(false)}
        aria-hidden={!open}
      />
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-[min(365px,85vw)] flex-col bg-white shadow-xl transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Menu"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="flex items-center justify-between bg-az-nav px-6 py-3.5 text-lg font-bold text-white">
          Olá! Explora
          <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" className="p-1">
            <X />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          <p className="px-6 pb-1 pt-3 text-base font-bold">Destaques</p>
          <DrawerLink to="/ofertas" icon={<Star size={18} />}>
            Ofertas
          </DrawerLink>
          <DrawerLink to="/mais-clicados" icon={<Star size={18} />}>
            Mais clicados
          </DrawerLink>
          <hr className="my-2" />
          <p className="px-6 pb-1 pt-3 text-base font-bold">Categorias</p>
          {categories?.map((c) => (
            <DrawerLink key={c.id} to={`/categoria/${c.slug}`} icon={<CategoryIcon name={c.icon} size={18} />}>
              {c.name}
            </DrawerLink>
          ))}
        </div>
      </aside>
    </header>
  )
}

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `shrink-0 whitespace-nowrap rounded-sm border px-2 py-2 hover:border-white ${isActive ? 'border-white' : 'border-transparent'}`
      }
    >
      {children}
    </NavLink>
  )
}

function DrawerLink({ to, icon, children }: { to: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-3 px-6 py-3 text-sm hover:bg-gray-100">
      <span className="text-gray-500">{icon}</span>
      {children}
    </Link>
  )
}
