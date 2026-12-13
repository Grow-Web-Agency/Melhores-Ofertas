import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/admin/AdminLayout'
import { RequireAuth } from './components/admin/RequireAuth'
import { PublicLayout } from './components/layout/PublicLayout'
import Home from './pages/Home'
import { CategoryPage, DealsPage, PopularPage, SearchPage } from './pages/Listing'
import NotFound from './pages/NotFound'
import ProductPage from './pages/Product'

// Admin em chunks separados (não pesa no site público)
const Login = lazy(() => import('./pages/admin/Login'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Products = lazy(() => import('./pages/admin/Products'))
const ProductForm = lazy(() => import('./pages/admin/ProductForm'))
const Categories = lazy(() => import('./pages/admin/Categories'))

export default function App() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-gray-500">A carregar…</div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="categoria/:slug" element={<CategoryPage />} />
          <Route path="pesquisa" element={<SearchPage />} />
          <Route path="ofertas" element={<DealsPage />} />
          <Route path="mais-clicados" element={<PopularPage />} />
          <Route path="p/:slug" element={<ProductPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin/login" element={<Login />} />
        <Route path="admin" element={<RequireAuth />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="produtos" element={<Products />} />
            <Route path="produtos/novo" element={<ProductForm />} />
            <Route path="produtos/:id" element={<ProductForm />} />
            <Route path="categorias" element={<Categories />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
