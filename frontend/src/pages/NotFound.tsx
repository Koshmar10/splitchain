import { Link } from 'react-router'
import { PagePlaceholder } from './PagePlaceholder.tsx'

export function NotFound() {
  return (
    <PagePlaceholder title="Pagina nu există">
      Adresa nu corespunde niciunei pagini. <Link to="/marketplace">Mergi la Marketplace</Link>
    </PagePlaceholder>
  )
}
