import type { ReactNode } from 'react'
import './PagePlaceholder.css'

type Props = {
  title: string
  children: ReactNode
}

export function PagePlaceholder({ title, children }: Props) {
  return (
    <section className="placeholder">
      <h1 className="placeholder__title">{title}</h1>
      <div className="placeholder__body">{children}</div>
    </section>
  )
}
