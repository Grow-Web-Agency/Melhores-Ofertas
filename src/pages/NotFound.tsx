import { Link } from 'react-router-dom'
import { Seo } from './Seo'

export default function NotFound() {
  return (
    <div className="m-5 bg-white px-6 py-16 text-center">
      <Seo title="Página não encontrada" noindex />
      <h1 className="mb-2 text-2xl font-bold">Ups! Esta página não existe.</h1>
      <p className="mb-6 text-gray-600">O produto pode ter sido removido ou o link está errado.</p>
      <Link to="/" className="rounded-full bg-az-yellow px-6 py-2.5 font-medium hover:bg-az-yellow-hover">
        Voltar ao início
      </Link>
    </div>
  )
}
