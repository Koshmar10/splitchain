import './SkeletonCard.css'

export function SkeletonCard() {
  return (
    <div className="skeleton-card" role="status">
      <span className="skeleton-card__label">Se încarcă</span>
      <div className="skeleton-card__image" aria-hidden="true" />
      <div className="skeleton-card__body" aria-hidden="true">
        <div className="skeleton-card__bar" />
        <div className="skeleton-card__bar" />
        <div className="skeleton-card__bar" />
        <div className="skeleton-card__bar skeleton-card__bar--thin" />
        <div className="skeleton-card__bar" />
      </div>
    </div>
  )
}
