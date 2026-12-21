import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { EmptyState } from './EmptyState.tsx'

describe('EmptyState', () => {
  it('afișează titlul, textul și linkul către marketplace', () => {
    render(
      <MemoryRouter>
        <EmptyState
          title="Nu ai încă fracțiuni"
          text="Cumpără prima fracțiune din Marketplace."
          action={{ label: 'Mergi la Marketplace', to: '/marketplace' }}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Nu ai încă fracțiuni' })).toBeInTheDocument()
    expect(screen.getByText('Cumpără prima fracțiune din Marketplace.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mergi la Marketplace' })).toHaveAttribute('href', '/marketplace')
  })
})
