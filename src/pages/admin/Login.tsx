import { type FormEvent, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Input } from '../../components/admin/ui'
import { useAuth } from '../../lib/auth'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

export default function Login() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'

  if (session) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setError(error.message === 'Invalid login credentials' ? 'Email ou senha incorretos.' : error.message)
    else navigate(from, { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-white px-4 pt-10">
      <p className="mb-5 text-3xl font-bold">
        melhores<span className="text-az-orange">ofertas</span>
      </p>
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg border border-gray-300 p-6">
        <h1 className="text-2xl font-normal">Iniciar sessão</h1>
        {!isSupabaseConfigured && (
          <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
            Supabase não configurado. Define VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no .env.local.
          </p>
        )}
        {error && <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        <label className="block space-y-1">
          <span className="text-sm font-bold">Email</span>
          <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-bold">Senha</span>
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'A entrar…' : 'Entrar'}
        </Button>
      </form>
    </div>
  )
}
