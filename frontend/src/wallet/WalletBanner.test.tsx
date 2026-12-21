import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { makeWallet } from '../test/fakeWallet.ts'
import { WalletBanner } from './WalletBanner.tsx'
import { WalletContext, type WalletState } from './WalletContext.ts'

function renderBanner(wallet: WalletState) {
  render(
    <WalletContext.Provider value={wallet}>
      <WalletBanner />
    </WalletContext.Provider>,
  )
}

describe('WalletBanner', () => {
  it('nu afișează nimic când e totul în regulă', () => {
    renderBanner(makeWallet())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('no-metamask: info cu link de instalare', () => {
    renderBanner(makeWallet({ status: 'no-metamask', address: null, chainId: null }))
    expect(screen.getByRole('status')).toHaveTextContent('MetaMask nu este instalat')
    const link = screen.getByRole('link', { name: 'Instalează MetaMask' })
    expect(link).toHaveAttribute('href', 'https://metamask.io/download/')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('wrong-network: numește rețeaua curentă și schimbă rețeaua', async () => {
    const wallet = makeWallet({ status: 'wrong-network', chainId: 1 })
    renderBanner(wallet)
    expect(screen.getByRole('alert')).toHaveTextContent('Ești pe Ethereum Mainnet')
    await userEvent.click(screen.getByRole('button', { name: 'Schimbă rețeaua' }))
    expect(wallet.switchNetwork).toHaveBeenCalledTimes(1)
  })

  it('error: afișează mesajul și îl închide', async () => {
    const wallet = makeWallet({ error: 'Ai respins conectarea în MetaMask.' })
    renderBanner(wallet)
    expect(screen.getByRole('alert')).toHaveTextContent('Ai respins conectarea în MetaMask.')
    await userEvent.click(screen.getByRole('button', { name: 'Închide' }))
    expect(wallet.clearError).toHaveBeenCalledTimes(1)
  })
})
