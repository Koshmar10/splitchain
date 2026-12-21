import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Input } from './Input.tsx'

describe('Input', () => {
  it('afișează eticheta și indiciul', () => {
    render(<Input id="qty" label="Cantitate" hint="Disponibile: 360 fracțiuni" />)
    const input = screen.getByLabelText('Cantitate')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).toHaveAccessibleDescription('Disponibile: 360 fracțiuni')
  })

  it('în eroare: aria-invalid și mesaj legat de câmp', () => {
    render(<Input id="qty" label="Cantitate" hint="indiciu" error="Poți cumpăra maxim 360 de fracțiuni." />)
    const input = screen.getByLabelText('Cantitate')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Poți cumpăra maxim 360 de fracțiuni.')).toBeVisible()
    expect(input).toHaveAccessibleDescription('Poți cumpăra maxim 360 de fracțiuni.')
    expect(screen.queryByText('indiciu')).not.toBeInTheDocument()
  })

  it('disabled dezactivează câmpul', () => {
    render(<Input id="qty" label="Cantitate" disabled />)
    expect(screen.getByLabelText('Cantitate')).toBeDisabled()
  })
})
