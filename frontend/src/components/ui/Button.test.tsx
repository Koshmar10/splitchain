import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button.tsx'

describe('Button', () => {
  it('folosește varianta primary implicit', () => {
    render(<Button>Salvează</Button>)
    expect(screen.getByRole('button', { name: 'Salvează' })).toHaveClass('button--primary')
  })

  it.each(['secondary', 'destructive'] as const)('afișează varianta %s', (variant) => {
    render(<Button variant={variant}>Acțiune</Button>)
    expect(screen.getByRole('button')).toHaveClass(`button--${variant}`)
  })

  it('apelează onClick la click', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('disabled blochează onClick', async () => {
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} disabled>
        Click
      </Button>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('se randează ca link cu href', () => {
    render(<Button href="https://metamask.io/download/">Instalează</Button>)
    expect(screen.getByRole('link', { name: 'Instalează' })).toHaveAttribute('href', 'https://metamask.io/download/')
  })
})
