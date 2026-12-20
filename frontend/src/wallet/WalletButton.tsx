import { formatEth, shortAddress } from '../lib/format.ts'
import { useWallet } from './useWallet.ts'
import './wallet.css'

export function WalletButton() {
  const { status, address, balance, connect, disconnect } = useWallet()

  if (status === 'no-metamask') return null

  if (status === 'disconnected' || status === 'connecting') {
    return (
      <button type="button" className="btn btn--primary" onClick={connect} disabled={status === 'connecting'}>
        {status === 'connecting' ? 'Se conectează…' : 'Conectează portofelul'}
      </button>
    )
  }

  return (
    <div className="wallet-account">
      <span className="wallet-account__address mono" title={address ?? undefined}>
        {address && shortAddress(address)}
      </span>
      {balance !== null && <span className="wallet-account__balance mono">{formatEth(balance)}</span>}
      <button type="button" className="btn btn--on-header" onClick={disconnect}>
        Deconectează
      </button>
    </div>
  )
}
