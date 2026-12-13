import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/auth'

export function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-gray-500">A carregar…</div>
  }
  if (!session) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}
