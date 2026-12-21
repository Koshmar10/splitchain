import { vi } from 'vitest'

type Handler = (...args: unknown[]) => void

export const vaultAddress = (id: number) => `0xVault${id}`
export const tokenAddress = (id: number) => `0xToken${id}`

export class FakeContract {
  listeners = new Map<string, Set<Handler>>()
  gate: Promise<void> = Promise.resolve() // întârzie înregistrarea listener-elor, ca să simulăm un `on` lent

  on = vi.fn(async (event: string, handler: Handler) => {
    await this.gate
    if (!this.listeners.has(event)) this.listeners.set(event, new Set())
    this.listeners.get(event)!.add(handler)
  })

  off = vi.fn(async (event: string, handler: Handler) => {
    this.listeners.get(event)?.delete(handler)
  })

  getListings = vi.fn(async () => chain.listings)
  getHoldings = vi.fn(async (user: string) => chain.holdings[user] ?? [])

  queryFilter = vi.fn(async (_event: string, from: number, to: number) =>
    chain.logs.filter((log) => log.blockNumber >= from && log.blockNumber <= to),
  )

  listenerCount() {
    return [...this.listeners.values()].reduce((sum, set) => sum + set.size, 0)
  }

  emit(event: string, ...args: unknown[]) {
    const handlers = [...(this.listeners.get(event) ?? []), ...(this.listeners.get('*') ?? [])]
    handlers.forEach((handler) => handler(...args))
  }
}

type RawInfo = ReturnType<typeof makeInfo>

export function makeInfo(id: number, overrides: Partial<{ fractionsSold: bigint; status: number; seller: string }> = {}) {
  return {
    vault: vaultAddress(id),
    seller: '0xSeller',
    fractionToken: tokenAddress(id),
    tokenId: BigInt(id),
    tokenURI: `ipfs://asset${id}`,
    totalFractions: 100n,
    fractionsSold: 0n,
    pricePerFraction: 10n ** 16n,
    reservePrice: 10n ** 18n,
    sellerProceeds: 0n,
    status: 0,
    ...overrides,
  }
}

export type FakeLog = {
  eventName: string
  args: Record<string, unknown>
  blockNumber: number
  index: number
  transactionHash: string
}

export const chain = {
  listings: [] as RawInfo[],
  holdings: {} as Record<string, { listingId: bigint; fractions: bigint; redeemValue: bigint; listing: RawInfo }[]>,
  logs: [] as FakeLog[],
  latestBlock: 100,
  timestamps: {} as Record<number, number>,
  contracts: new Map<string, FakeContract>(),
}

export function contractAt(address: string) {
  if (!chain.contracts.has(address)) chain.contracts.set(address, new FakeContract())
  return chain.contracts.get(address)!
}

export const factory = () => contractAt('factory')

export function resetChain() {
  chain.listings = []
  chain.holdings = {}
  chain.logs = []
  chain.latestBlock = 100
  chain.timestamps = {}
  chain.contracts.clear()
}

// o cumpărare făcută "din alt tab": schimbă starea și emite evenimentul
export function buyFractions(id: number, amount: bigint) {
  const info = chain.listings[id]
  info.fractionsSold += amount
  contractAt(vaultAddress(id)).emit('FractionsBought', '0xBuyer', amount, amount * info.pricePerFraction, info.fractionsSold)
}

export const readProviderFake = {
  getBlockNumber: vi.fn(async () => chain.latestBlock),
  getBlock: vi.fn(async (number: number) => ({ timestamp: chain.timestamps[number] ?? 0 })),
}

// pentru vi.mock('../contracts/client.ts', ...)
export const clientMock = {
  readProvider: readProviderFake,
  getFactory: () => factory(),
  getVault: (address: string) => contractAt(address),
  getToken: (address: string) => contractAt(address),
}
