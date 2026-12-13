import { BarChart3, ExternalLink, FolderTree, LogOut, Menu, Package, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { supabase } from '../../lib/supabase'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
  { to: '/admin/produtos', label: 'Produtos', icon: Package, end: false },
  { to: '/admin/categorias', label: 'Categorias', icon: FolderTree, end: false },
]

export function AdminLayout() {
  const { session } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const [lastPath, setLastPath] = useState(location.pathname)
  if (location.pathname !== lastPath) {
    setLastPath(location.pathname)
    setOpen(false)
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-az-dark text-gray-200">
      <div className="flex items-center justify-between px-5 py-4">
        <Link to="/admin" className="text-lg font-bold text-white">
          melhores<span className="text-az-orange">ofertas</span> <span className="text-xs font-normal text-gray-400">admin</span>
        </Link>
        <button type="button" className="md:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu">
          <X size={20} />
        </button>
      </div>
      <Link
        to="/admin/produtos/novo"
        className="mx-4 mb-4 flex items-center justify-center gap-2 rounded-md bg-az-yellow py-2 text-sm font-medium text-black hover:bg-az-yellow-hover"
      >
        <Plus size={16} /> Novo produto
      </Link>
      <nav className="flex-1 space-y-1 px-2">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-az-nav-light text-white' : 'hover:bg-az-nav'}`
            }
          >
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-2 text-sm">
        <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-az-nav">
          <ExternalLink size={18} /> Ver site
        </a>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-az-nav"
        >
          <LogOut size={18} /> Sair
        </button>
        <p className="truncate px-3 pt-1 text-xs text-gray-500">{session?.user.email}</p>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#f3f4f6]">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 md:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 bg-az-dark px-4 py-3 text-white md:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menu">
            <Menu />
          </button>
          <span className="font-bold">Admin</span>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
