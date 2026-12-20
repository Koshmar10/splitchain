export type NetworkConfig = {
  chainId: number
  name: string
  rpcUrl: string
  explorerUrl?: string
}

const networks: Record<number, NetworkConfig> = {
  31337: {
    chainId: 31337,
    name: 'Anvil',
    rpcUrl: 'http://127.0.0.1:8545',
  },
  11155111: {
    chainId: 11155111,
    name: 'Sepolia',
    rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
    explorerUrl: 'https://sepolia.etherscan.io',
  },
}

const chainId = Number(import.meta.env.VITE_CHAIN_ID ?? 31337)

if (!networks[chainId]) {
  throw new Error(`VITE_CHAIN_ID=${chainId} nu e o rețea cunoscută (${Object.keys(networks).join(', ')})`)
}

// Reteaua pe care trebuie sa fie portofelul.
export const expectedNetwork: NetworkConfig = networks[chainId]

export const toHexChainId = (id: number) => `0x${id.toString(16)}`
