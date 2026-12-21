import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { makeWallet, testAddress } from '../test/fakeWallet.ts'
import { UserMenu } from './UserMenu.tsx'
import { WalletContext, type WalletState } from './WalletContext.ts'

function renderMenu(wallet: WalletState) {
  const onClose = vi.fn()
  const containerRef = createRef<HTMLDivElement>()
  render(
    <WalletContext.Provider value={wallet}>
      <div ref={containerRef}>
        <UserMenu containerRef={containerRef} onClose={onClose} />
      </div>
    </WalletContext.Provider>,
  )
  return onClose
}

describe('UserMenu', () => {
  it('arată adresa scurtă, rețeaua și soldul', () => {
    renderMenu(makeWallet())
    expect(screen.getByText('0xf39F…2266')).toBeInTheDocument()
    expect(screen.getByText('MetaMask · Anvil')).toBeInTheDocument()
    expect(screen.getByText('Sold')).toBeInTheDocument()
    expect(screen.getByText(/2,45 ETH/)).toBeInTheDocument()
  })

  it('arată "—" când soldul nu e cunoscut', () => {
    renderMenu(makeWallet({ balance: null }))
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('copiază adresa completă și confirmă', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    renderMenu(makeWallet())
    await user.click(screen.getByRole('button', { name: 'Copiază adresa' }))
    expect(writeText).toHaveBeenCalledWith(testAddress)
    expect(await screen.findByText('Adresa a fost copiată')).toBeInTheDocument()
  })

  it('arată o eroare când copierea eșuează', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('fără clipboard'))
    renderMenu(makeWallet())
    await user.click(screen.getByRole('button', { name: 'Copiază adresa' }))
    expect(await screen.findByText('Nu s-a putut copia adresa')).toBeInTheDocument()
  })

  it('Deconectare apelează disconnect și închide', async () => {
    const wallet = makeWallet()
    const onClose = renderMenu(wallet)
    await userEvent.click(screen.getByRole('button', { name: 'Deconectare' }))
    expect(wallet.disconnect).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledWith('connect')
  })

  it('Escape cere închiderea cu întoarcerea focusului', async () => {
    const onClose = renderMenu(makeWallet())
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledWith('avatar')
  })

  it('click în afară închide meniul', async () => {
    function Host() {
      const [open, setOpen] = useState(true)
      const containerRef = useRef<HTMLDivElement>(null)
      return (
        <WalletContext.Provider value={makeWallet()}>
          <button type="button">în afară</button>
          <div ref={containerRef}>{open && <UserMenu containerRef={containerRef} onClose={() => setOpen(false)} />}</div>
        </WalletContext.Provider>
      )
    }
    render(<Host />)
    await userEvent.click(screen.getByText('Sold'))
    expect(screen.getByText('Sold')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'în afară' }))
    expect(screen.queryByText('Sold')).not.toBeInTheDocument()
  })
})
