import { vi } from 'vitest'
import type { WalletState } from '../wallet/WalletContext.ts'

export const testAddress = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'

export function makeWallet(overrides: Partial<WalletState> = {}): WalletState {
  return {
    status: 'connected',
    address: testAddress,
    chainId: 31337,
    balance: 2450000000000000000n,
    error: null,
    provider: null,
    connect: vi.fn(async () => {}),
    disconnect: vi.fn(async () => {}),
    switchNetwork: vi.fn(async () => {}),
    getSigner: vi.fn(),
    clearError: vi.fn(),
    ...overrides,
  }
}
