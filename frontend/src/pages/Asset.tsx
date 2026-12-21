import { useParams } from 'react-router'
import { Alert } from '../components/ui/Alert.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Progress } from '../components/ui/Progress.tsx'
import { StatusBadge } from '../components/ui/StatusBadge.tsx'
import type { HistoryType } from '../contracts/data.ts'
import { formatEth, shortAddress } from '../lib/format.ts'
import { useHistory } from '../hooks/useHistory.ts'
import { useListings } from '../hooks/useListings.ts'
import { PagePlaceholder } from './PagePlaceholder.tsx'
import './DataPages.css'

const typeLabels: Record<HistoryType, string> = {
  buy: 'Cumpărare',
  buyout: 'Buyout',
  redeem: 'Redeem',
  withdraw: 'Retragere',
}

export function Asset() {
  const { id } = useParams()
  const listings = useListings()
  const listingId = /^\d+$/.test(id ?? '') ? Number(id) : -1
  const listing = listings.data?.find((l) => l.id === listingId) ?? null
  const history = useHistory(listing?.vault ?? null)

  const title = `Activul #${id}`
  const retry = <Button variant="secondary" onClick={listings.reload}>Încearcă din nou</Button>

  if (listings.error && !listings.data) {
    return (
      <PagePlaceholder title={title}>
        <Alert variant="error" title="Eroare" text={listings.error} action={retry} />
      </PagePlaceholder>
    )
  }
  if (listings.loading) {
    return (
      <PagePlaceholder title={title}>
        <p>Se încarcă…</p>
      </PagePlaceholder>
    )
  }
  if (!listing) {
    return (
      <PagePlaceholder title={title}>
        <p>Activul nu există.</p>
      </PagePlaceholder>
    )
  }

  return (
    <PagePlaceholder title={title}>
      {(listings.error || history.error) && (
        <Alert
          variant="error"
          title="Eroare"
          text={listings.error ?? history.error ?? ''}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                listings.reload()
                history.reload()
              }}
            >
              Încearcă din nou
            </Button>
          }
        />
      )}
      <StatusBadge status={listing.status} />
      <p>
        {listing.fractionsSold.toString()} / {listing.totalFractions.toString()} fracțiuni vândute
      </p>
      <Progress
        value={Number(listing.fractionsSold)}
        max={Number(listing.totalFractions)}
        label="Fracțiuni vândute"
      />
      <h2>Istoric</h2>
      {history.loading && <p>Se încarcă…</p>}
      {history.data?.length === 0 && <p>Nu există tranzacții încă.</p>}
      <ul className="data-list">
        {history.data?.map((entry) => (
          <li key={entry.id} className="data-list__item">
            <strong>{typeLabels[entry.type]}</strong>
            <span>{shortAddress(entry.account)}</span>
            {entry.fractions !== null && <span>{entry.fractions.toString()} fracțiuni</span>}
            <span>{formatEth(entry.amount)}</span>
            <span>{entry.date.toLocaleString('ro-RO')}</span>
          </li>
        ))}
      </ul>
    </PagePlaceholder>
  )
}
