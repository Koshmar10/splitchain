import { useContext } from 'react'
import { WalletContext } from './WalletContext.ts'

export function useWallet() {
  const wallet = useContext(WalletContext)
  if (!wallet) throw new Error('useWallet trebuie folosit în interiorul <WalletProvider>')
  return wallet
}
