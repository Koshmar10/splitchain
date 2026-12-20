import { Link } from 'react-router'
import { PagePlaceholder } from './PagePlaceholder.tsx'

export function SellerDashboard() {
  return (
    <PagePlaceholder title="Panou vânzător">
      Câștiguri de retras, listările tale cu status și cumpărătorii recenți.{' '}
      <Link to="/sell/new">Listare nouă</Link>
    </PagePlaceholder>
  )
}
