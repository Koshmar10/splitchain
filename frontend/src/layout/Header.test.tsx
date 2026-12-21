import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { makeWallet } from '../test/fakeWallet.ts'
import { WalletContext, type WalletState } from '../wallet/WalletContext.ts'
import { Header } from './Header.tsx'

function withProviders(wallet: WalletState, path: string) {
  return (
    <WalletContext.Provider value={wallet}>
      <MemoryRouter initialEntries={[path]}>
        <Header />
      </MemoryRouter>
    </WalletContext.Provider>
  )
}

function renderHeader(wallet: WalletState, path = '/') {
  const view = render(withProviders(wallet, path))
  return { rerender: (next: WalletState) => view.rerender(withProviders(next, path)) }
}

const menuPanel = () => document.getElementById('user-menu')

describe('Header', () => {
  it('marchează linkul activ cu aria-current', () => {
    renderHeader(makeWallet(), '/portfolio')
    expect(screen.getByRole('link', { name: 'Portofoliu' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Marketplace' })).not.toHaveAttribute('aria-current')
  })

  it('nu marchează niciun link pe pagina de start', () => {
    renderHeader(makeWallet(), '/')
    expect(screen.getByRole('navigation').querySelector('[aria-current]')).toBeNull()
  })

  it('are link spre start cu numele Splitchain', () => {
    renderHeader(makeWallet())
    expect(screen.getByRole('link', { name: 'Splitchain' })).toHaveAttribute('href', '/')
  })

  it('conectat: butonul avatar deschide meniul', async () => {
    renderHeader(makeWallet())
    const avatar = screen.getByRole('button', { name: 'Meniul contului' })
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Conectează portofelul' })).not.toBeInTheDocument()
    await userEvent.click(avatar)
    expect(avatar).toHaveAttribute('aria-expanded', 'true')
    expect(avatar).toHaveAttribute('aria-controls', 'user-menu')
    expect(menuPanel()).toBeInTheDocument()
  })

  it('al doilea click pe avatar închide meniul', async () => {
    renderHeader(makeWallet())
    const avatar = screen.getByRole('button', { name: 'Meniul contului' })
    await userEvent.click(avatar)
    await userEvent.click(avatar)
    expect(avatar).toHaveAttribute('aria-expanded', 'false')
    expect(menuPanel()).toBeNull()
  })

  it('meniul se închide dacă contul dispare din MetaMask', async () => {
    const { rerender } = renderHeader(makeWallet())
    await userEvent.click(screen.getByRole('button', { name: 'Meniul contului' }))
    rerender(makeWallet({ status: 'disconnected', address: null, balance: null }))
    rerender(makeWallet())
    expect(screen.getByRole('button', { name: 'Meniul contului' })).toHaveAttribute('aria-expanded', 'false')
    expect(menuPanel()).toBeNull()
  })

  it('după Deconectare focusul ajunge pe "Conectează portofelul"', async () => {
    const wallet = makeWallet()
    const { rerender } = renderHeader(wallet)
    await userEvent.click(screen.getByRole('button', { name: 'Meniul contului' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deconectare' }))
    expect(wallet.disconnect).toHaveBeenCalledTimes(1)
    rerender(makeWallet({ status: 'disconnected', address: null, balance: null }))
    expect(screen.getByRole('button', { name: 'Conectează portofelul' })).toHaveFocus()
  })

  it('Escape închide meniul și readuce focusul pe avatar', async () => {
    renderHeader(makeWallet())
    const avatar = screen.getByRole('button', { name: 'Meniul contului' })
    await userEvent.click(avatar)
    await userEvent.keyboard('{Escape}')
    expect(menuPanel()).toBeNull()
    expect(avatar).toHaveFocus()
  })

  it('rețea greșită: tot avatarul', () => {
    renderHeader(makeWallet({ status: 'wrong-network', chainId: 1 }))
    expect(screen.getByRole('button', { name: 'Meniul contului' })).toBeInTheDocument()
  })

  it('deconectat: butonul "Conectează portofelul" apelează connect', async () => {
    const wallet = makeWallet({ status: 'disconnected', address: null, balance: null })
    renderHeader(wallet)
    expect(screen.queryByRole('button', { name: 'Meniul contului' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Conectează portofelul' }))
    expect(wallet.connect).toHaveBeenCalledTimes(1)
  })

  it('se conectează: buton dezactivat cu text de așteptare', () => {
    renderHeader(makeWallet({ status: 'connecting', address: null }))
    expect(screen.getByRole('button', { name: 'Se conectează…' })).toBeDisabled()
  })

  it('fără MetaMask: butonul de conectare e dezactivat', () => {
    renderHeader(makeWallet({ status: 'no-metamask', address: null, chainId: null, balance: null }))
    expect(screen.getByRole('button', { name: 'Conectează portofelul' })).toBeDisabled()
  })
})
