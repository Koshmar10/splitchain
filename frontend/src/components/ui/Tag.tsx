import type { ReactNode } from 'react'
import './Badge.css'

export function Tag({ variant, children }: { variant: 'highlight' | 'neutral'; children: ReactNode }) {
  return <span className={`badge badge--${variant}`}>{children}</span>
}
