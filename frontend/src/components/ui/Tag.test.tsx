import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Tag } from './Tag.tsx'

describe('Tag', () => {
  it.each(['highlight', 'neutral'] as const)('afișează textul în varianta %s', (variant) => {
    render(<Tag variant={variant}>18% sub mediană</Tag>)
    expect(screen.getByText('18% sub mediană')).toHaveClass(`badge--${variant}`)
  })
})
