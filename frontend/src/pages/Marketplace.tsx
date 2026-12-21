import { Link } from 'react-router'
import { Alert } from '../components/ui/Alert.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Progress } from '../components/ui/Progress.tsx'
import { StatusBadge } from '../components/ui/StatusBadge.tsx'
import { formatEth } from '../lib/format.ts'
import { useListings } from '../hooks/useListings.ts'
import { PagePlaceholder } from './PagePlaceholder.tsx'
import './DataPages.css'

export function Marketplace() {
  const { data: listings, loading, error, reload } = useListings()

  return (
    <PagePlaceholder title="Marketplace">
      {error && (
        <Alert
          variant="error"
          title="Eroare"
          text={error}
          action={<Button variant="secondary" onClick={reload}>Încearcă din nou</Button>}
        />
      )}
      {loading && <p>Se încarcă…</p>}
      {listings?.length === 0 && <p>Nu există active listate.</p>}
      <ul className="data-list">
        {listings?.map((listing) => (
          <li key={listing.id} className="data-list__item">
            <Link to={`/asset/${listing.id}`}>Activul #{listing.id}</Link>
            <StatusBadge status={listing.status} />
            <span>
              {listing.fractionsSold.toString()} / {listing.totalFractions.toString()} fracțiuni
            </span>
            <Progress
              value={Number(listing.fractionsSold)}
              max={Number(listing.totalFractions)}
              label={`Activul #${listing.id}`}
            />
            <span>{formatEth(listing.pricePerFraction)} / fracțiune</span>
          </li>
        ))}
      </ul>
    </PagePlaceholder>
  )
}
