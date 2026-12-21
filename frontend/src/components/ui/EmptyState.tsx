import { Link } from 'react-router'
import emptyCube from '../../assets/icons/empty-cube.svg'
import './Button.css'
import './EmptyState.css'

type EmptyStateProps = {
  title: string
  text: string
  action: { label: string; to: string }
}

export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <section className="empty-state">
      <div className="empty-state__icon">
        <img src={emptyCube} alt="" />
      </div>
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__text">{text}</p>
      <Link to={action.to} className="button button--primary">
        {action.label}
      </Link>
    </section>
  )
}
