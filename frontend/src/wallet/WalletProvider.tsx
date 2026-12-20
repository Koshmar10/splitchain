import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { BrowserProvider, getAddress } from 'ethers'
import { expectedNetwork, toHexChainId } from '../config/network.ts'
import { WalletContext, type WalletState, type WalletStatus } from './WalletContext.ts'

// Setat la "Deconecteaza", ca la refresh sa nu ne reconectam singuri.
const DISCONNECTED_KEY = 'splitchain-wallet-disconnected'

// Coduri de eroare EIP-1193 / MetaMask
const USER_REJECTED = 4001
const UNKNOWN_CHAIN = 4902

function errorCode(error: unknown): number | undefined {
  const e = error as { code?: number; data?: { originalError?: { code?: number } } }
  return e?.data?.originalError?.code ?? e?.code
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const ethereum = window.ethereum
  // "any": providerul accepta schimbarea retelei in loc sa arunce erori.
  const provider = useMemo(() => (ethereum ? new BrowserProvider(ethereum, 'any') : null), [ethereum])

  const [address, setAddress] = useState<string | null>(null)
  const [chainId, setChainId] = useState<number | null>(null)
  const [balance, setBalance] = useState<bigint | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const readChainId = useCallback(async () => {
    if (!ethereum) return
    const hex = (await ethereum.request({ method: 'eth_chainId' })) as string
    setChainId(Number.parseInt(hex, 16))
  }, [ethereum])

  const applyAccounts = useCallback((accounts: string[]) => {
    setAddress(accounts[0] ? getAddress(accounts[0]) : null)
  }, [])

  // La pornire: contul deja autorizat, fara popup.
  useEffect(() => {
    if (!ethereum) return
    const restore = async () => {
      await readChainId()
      if (localStorage.getItem(DISCONNECTED_KEY)) return
      applyAccounts((await ethereum.request({ method: 'eth_accounts' })) as string[])
    }
    restore().catch(() => {})
  }, [ethereum, readChainId, applyAccounts])

  // Schimbari facute din MetaMask.
  useEffect(() => {
    if (!ethereum) return
    const onAccounts = (accounts: string[]) => {
      if (!localStorage.getItem(DISCONNECTED_KEY)) applyAccounts(accounts)
    }
    const onChain = (hex: string) => setChainId(Number.parseInt(hex, 16))
    ethereum.on('accountsChanged', onAccounts)
    ethereum.on('chainChanged', onChain)
    return () => {
      ethereum.removeListener('accountsChanged', onAccounts)
      ethereum.removeListener('chainChanged', onChain)
    }
  }, [ethereum, applyAccounts])

  // Soldul: la schimbarea contului / retelei si la fiecare bloc nou.
  useEffect(() => {
    if (!provider || !address) return
    let cancelled = false
    const refresh = async () => {
      const wei = await provider.getBalance(address)
      if (!cancelled) setBalance(wei)
    }
    refresh().catch(() => {})
    provider.on('block', refresh)
    return () => {
      cancelled = true
      provider.off('block', refresh)
    }
  }, [provider, address, chainId])

  const connect = useCallback(async () => {
    if (!ethereum) return
    setConnecting(true)
    setError(null)
    try {
      const accounts = (await ethereum.request({ method: 'eth_requestAccounts' })) as string[]
      localStorage.removeItem(DISCONNECTED_KEY)
      applyAccounts(accounts)
      await readChainId()
    } catch (e) {
      setError(errorCode(e) === USER_REJECTED ? 'Ai respins conectarea în MetaMask.' : 'Conectarea a eșuat.')
    } finally {
      setConnecting(false)
    }
  }, [ethereum, applyAccounts, readChainId])

  const disconnect = useCallback(async () => {
    localStorage.setItem(DISCONNECTED_KEY, '1')
    setAddress(null)
    setBalance(null)
    // Revoca permisiunea, ca urmatorul "Conecteaza" sa ceara din nou acordul.
    await ethereum
      ?.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] })
      .catch(() => {})
  }, [ethereum])

  const switchNetwork = useCallback(async () => {
    if (!ethereum) return
    setError(null)
    const chainIdHex = toHexChainId(expectedNetwork.chainId)
    try {
      await ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainIdHex }] })
    } catch (e) {
      if (errorCode(e) === UNKNOWN_CHAIN) {
        // MetaMask nu stie reteaua: o adaugam (si o selectam).
        await ethereum
          .request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: chainIdHex,
                chainName: expectedNetwork.name,
                rpcUrls: [expectedNetwork.rpcUrl],
                nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
                blockExplorerUrls: expectedNetwork.explorerUrl ? [expectedNetwork.explorerUrl] : undefined,
              },
            ],
          })
          .catch(() => setError('Nu s-a putut adăuga rețeaua în MetaMask.'))
      } else if (errorCode(e) === USER_REJECTED) {
        setError('Ai respins schimbarea rețelei.')
      } else {
        setError('Schimbarea rețelei a eșuat.')
      }
    }
  }, [ethereum])

  const getSigner = useCallback(() => {
    if (!provider) throw new Error('MetaMask nu este instalat.')
    return provider.getSigner()
  }, [provider])

  const clearError = useCallback(() => setError(null), [])

  let status: WalletStatus
  if (!ethereum) status = 'no-metamask'
  else if (connecting) status = 'connecting'
  else if (!address) status = 'disconnected'
  else if (chainId !== expectedNetwork.chainId) status = 'wrong-network'
  else status = 'connected'

  const value: WalletState = {
    status,
    address,
    chainId,
    balance: address ? balance : null,
    error,
    provider,
    connect,
    disconnect,
    switchNetwork,
    getSigner,
    clearError,
  }

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}
