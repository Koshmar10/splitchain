import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TableRow } from './TableRow.tsx'

function renderRow(selected?: boolean) {
  render(
    <table>
      <tbody>
        <TableRow selected={selected}>
          <td>Apartament</td>
          <td>120</td>
        </TableRow>
      </tbody>
    </table>,
  )
  return screen.getByRole('row')
}

describe('TableRow', () => {
  it('afișează celulele', () => {
    renderRow()
    expect(screen.getByRole('cell', { name: 'Apartament' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '120' })).toBeInTheDocument()
  })

  it('nu e selectat implicit', () => {
    expect(renderRow()).not.toHaveClass('table-row--selected')
  })

  it('selected adaugă clasa și atributul', () => {
    const row = renderRow(true)
    expect(row).toHaveClass('table-row--selected')
    expect(row).toHaveAttribute('aria-selected', 'true')
  })
})
