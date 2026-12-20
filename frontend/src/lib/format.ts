import { formatEther } from 'ethers'

// 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 → 0xf39F…2266
export function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

// wei → „9 999,9876 ETH”
export function formatEth(wei: bigint, maxDecimals = 4) {
  const value = Number(formatEther(wei))
  return `${value.toLocaleString('ro-RO', { maximumFractionDigits: maxDecimals })} ETH`
}
