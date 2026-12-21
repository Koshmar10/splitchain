import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SkeletonCard } from './SkeletonCard.tsx'

describe('SkeletonCard', () => {
  it('se randează cu eticheta pentru cititoarele de ecran', () => {
    render(<SkeletonCard />)
    expect(screen.getByRole('status')).toHaveTextContent('Se încarcă')
  })
})
