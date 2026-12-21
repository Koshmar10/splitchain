import './Badge.css'

export type ListingStatus = 'for-sale' | 'sold-out' | 'bought-out'

const labels: Record<ListingStatus, string> = {
  'for-sale': 'În vânzare',
  'sold-out': 'Vândut integral',
  'bought-out': 'Buyout finalizat',
}

export function StatusBadge({ status }: { status: ListingStatus }) {
  return <span className={`badge badge--${status}`}>{labels[status]}</span>
}
