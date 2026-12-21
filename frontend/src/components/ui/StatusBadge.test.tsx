import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge.tsx'

describe('StatusBadge', () => {
  it.each([
    ['for-sale', 'În vânzare'],
    ['sold-out', 'Vândut integral'],
    ['bought-out', 'Buyout finalizat'],
  ] as const)('%s afișează "%s"', (status, text) => {
    render(<StatusBadge status={status} />)
    expect(screen.getByText(text)).toHaveClass(`badge--${status}`)
  })
})
