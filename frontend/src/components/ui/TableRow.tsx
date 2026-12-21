import type { ReactNode } from 'react'
import './TableRow.css'

export function TableRow({ selected = false, children }: { selected?: boolean; children: ReactNode }) {
  return (
    <tr className={`table-row${selected ? ' table-row--selected' : ''}`} aria-selected={selected || undefined}>
      {children}
    </tr>
  )
}
