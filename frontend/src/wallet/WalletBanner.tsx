import { Alert } from '../components/ui/Alert.tsx'
import { Button } from '../components/ui/Button.tsx'
import { expectedNetwork, networkName } from '../config/network.ts'
import { useWallet } from './useWallet.ts'

export function WalletBanner() {
  const { status, chainId, error, switchNetwork, clearError } = useWallet()

  return (
    <>
      {status === 'no-metamask' && (
        <Alert
          variant="info"
          title="MetaMask nu este instalat"
          text="Ai nevoie de extensia MetaMask (sau de MetaMask Mobile) ca să te conectezi și să cumperi fracțiuni."
          action={
            <Button href="https://metamask.io/download/" target="_blank" rel="noreferrer">
              Instalează MetaMask
            </Button>
          }
        />
      )}

      {status === 'wrong-network' && (
        <Alert
          variant="warning"
          title={`Ești pe ${networkName(chainId)}`}
          text={`Aplicația funcționează doar pe rețeaua de test ${expectedNetwork.name}. Tranzacțiile sunt blocate până schimbi rețeaua.`}
          action={<Button onClick={switchNetwork}>Schimbă rețeaua</Button>}
        />
      )}

      {error && (
        <Alert
          variant="error"
          title={error}
          action={
            <Button variant="secondary" onClick={clearError}>
              Închide
            </Button>
          }
        />
      )}
    </>
  )
}
