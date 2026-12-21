import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Progress } from './Progress.tsx'

describe('Progress', () => {
  it('expune valorile ARIA', () => {
    render(<Progress value={256} max={400} />)
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '256')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '400')
  })

  it('umple procentul corect', () => {
    render(<Progress value={256} max={400} />)
    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ width: '64%' })
  })

  it('nu depășește 100%', () => {
    render(<Progress value={500} max={400} />)
    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ width: '100%' })
  })
})
