import { Link } from 'react-router'
import { Alert } from '../components/ui/Alert.tsx'
import { Button } from '../components/ui/Button.tsx'
import { StatusBadge } from '../components/ui/StatusBadge.tsx'
import { formatEth } from '../lib/format.ts'
import { useHoldings } from '../hooks/useHoldings.ts'
import { useWallet } from '../wallet/useWallet.ts'
import { PagePlaceholder } from './PagePlaceholder.tsx'
import './DataPages.css'

export function Portfolio() {
  const { address } = useWallet()
  const { data: holdings, loading, error, reload } = useHoldings(address)

  if (!address) {
    return (
      <PagePlaceholder title="Portofoliu">
        <p>Conectează portofelul ca să îți vezi fracțiunile.</p>
      </PagePlaceholder>
    )
  }

  return (
    <PagePlaceholder title="Portofoliu">
      {error && (
        <Alert
          variant="error"
          title="Eroare"
          text={error}
          action={<Button variant="secondary" onClick={reload}>Încearcă din nou</Button>}
        />
      )}
      {loading && <p>Se încarcă…</p>}
      {holdings?.length === 0 && <p>Nu deții fracțiuni în niciun activ.</p>}
      <ul className="data-list">
        {holdings?.map((holding) => (
          <li key={holding.listingId} className="data-list__item">
            <Link to={`/asset/${holding.listingId}`}>Activul #{holding.listingId}</Link>
            <StatusBadge status={holding.listing.status} />
            <span>{holding.fractions.toString()} fracțiuni</span>
            <span>Valoare redeem: {formatEth(holding.redeemValue)}</span>
          </li>
        ))}
      </ul>
    </PagePlaceholder>
  )
}
