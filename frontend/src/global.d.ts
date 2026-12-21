import type { Eip1193Provider } from 'ethers'

// Providerul injectat de MetaMask: request (EIP-1193) plus evenimentele lui.
type InjectedProvider = Eip1193Provider & {
  isMetaMask?: boolean
  on(event: 'accountsChanged', handler: (accounts: string[]) => void): void
  on(event: 'chainChanged', handler: (chainId: string) => void): void
  removeListener(event: 'accountsChanged', handler: (accounts: string[]) => void): void
  removeListener(event: 'chainChanged', handler: (chainId: string) => void): void
}

declare global {
  interface Window {
    // undefined cand nu e instalat niciun portofel
    ethereum?: InjectedProvider
  }

  interface ImportMetaEnv {
    readonly VITE_CHAIN_ID?: string
    readonly VITE_PINATA_GATEWAY?: string
  }
}
