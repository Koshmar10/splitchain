import { createContext } from 'react'
import type { BrowserProvider, JsonRpcSigner } from 'ethers'

export type WalletStatus = 'no-metamask' | 'disconnected' | 'connecting' | 'wrong-network' | 'connected'

export type WalletState = {
  status: WalletStatus
  address: string | null
  chainId: number | null
  balance: bigint | null // wei
  error: string | null
  provider: BrowserProvider | null
  connect: () => Promise<void>
  disconnect: () => Promise<void>
  switchNetwork: () => Promise<void>
  getSigner: () => Promise<JsonRpcSigner>
  clearError: () => void
}

export const WalletContext = createContext<WalletState | null>(null)
