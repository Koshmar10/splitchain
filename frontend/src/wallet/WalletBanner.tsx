import { expectedNetwork } from '../config/network.ts'
import { useWallet } from './useWallet.ts'
import './wallet.css'

export function WalletBanner() {
  const { status, error, switchNetwork, clearError } = useWallet()

  return (
    <>
      {status === 'no-metamask' && (
        <div className="banner banner--info" role="status">
          <span>MetaMask nu este instalat. Ai nevoie de el ca să cumperi sau să listezi active.</span>
          <a className="btn btn--primary" href="https://metamask.io/download/" target="_blank" rel="noreferrer">
            Instalează MetaMask
          </a>
        </div>
      )}

      {status === 'wrong-network' && (
        <div className="banner banner--warning" role="alert">
          <span>Portofelul e pe altă rețea. Aplicația folosește {expectedNetwork.name}.</span>
          <button type="button" className="btn btn--primary" onClick={switchNetwork}>
            Schimbă rețeaua
          </button>
        </div>
      )}

      {error && (
        <div className="banner banner--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secondary" onClick={clearError}>
            Închide
          </button>
        </div>
      )}
    </>
  )
}
