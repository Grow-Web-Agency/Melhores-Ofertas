import { Link } from 'react-router-dom'
import { useCategories } from '../../lib/queries'
import { Logo, SITE_NAME } from './Logo'

const YEAR = new Date().getFullYear()

export function Footer() {
  const { data: categories } = useCategories()
  return (
    <footer className="mt-8">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="block w-full bg-az-nav-light py-4 text-center text-sm text-white hover:bg-[#485769]"
      >
        Voltar ao topo
      </button>
      <div className="bg-az-nav text-white">
        <div className="mx-auto grid max-w-5xl gap-8 px-6 py-10 sm:grid-cols-3">
          <div>
            <h3 className="mb-3 font-bold">Conhece-nos</h3>
            <p className="text-sm leading-relaxed text-gray-300">
              Selecionamos os melhores produtos da Amazon para poupares tempo na escolha.
            </p>
          </div>
          <div>
            <h3 className="mb-3 font-bold">Categorias</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              {categories?.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link to={`/categoria/${c.slug}`} className="hover:underline">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-3 font-bold">Atalhos</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              <li>
                <Link to="/ofertas" className="hover:underline">Ofertas</Link>
              </li>
              <li>
                <Link to="/mais-clicados" className="hover:underline">Mais clicados</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-az-dark py-8 text-center text-xs text-gray-400">
        <div className="mb-4 flex justify-center">
          <Logo />
        </div>
        <p className="mx-auto max-w-2xl px-4 leading-relaxed">
          Como Associado da Amazon, {SITE_NAME} recebe comissões por compras elegíveis. Os preços e a disponibilidade
          podem variar; confirma sempre na Amazon antes de comprar. Amazon e o logótipo da Amazon são marcas
          registadas da Amazon.com, Inc. ou das suas filiais.
        </p>
        <p className="mt-3">© {YEAR} {SITE_NAME}</p>
      </div>
    </footer>
  )
}
