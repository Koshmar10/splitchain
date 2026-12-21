import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Alert } from './Alert.tsx'

describe('Alert', () => {
  it.each([
    ['warning', 'alert'],
    ['error', 'alert'],
    ['info', 'status'],
  ] as const)('varianta %s are rolul %s', (variant, role) => {
    render(<Alert variant={variant} title="Titlu" text="Descriere" />)
    const alert = screen.getByRole(role)
    expect(alert).toHaveClass(`alert--${variant}`)
    expect(alert).toHaveTextContent('Titlu')
    expect(alert).toHaveTextContent('Descriere')
  })

  it('afișează acțiunea', () => {
    render(<Alert variant="info" title="Titlu" action={<button type="button">Fă ceva</button>} />)
    expect(screen.getByRole('button', { name: 'Fă ceva' })).toBeInTheDocument()
  })
})
