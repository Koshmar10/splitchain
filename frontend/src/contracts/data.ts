import type { EventLog } from 'ethers'
import type { ListingStatus } from '../components/ui/StatusBadge.tsx'
import { contractAddresses } from '../config/contracts.ts'
import { getFactory, getVault, readProvider } from './client.ts'

export type Listing = {
  id: number
  vault: string
  seller: string
  fractionToken: string
  tokenId: bigint
  tokenURI: string
  totalFractions: bigint
  fractionsSold: bigint
  pricePerFraction: bigint
  reservePrice: bigint
  sellerProceeds: bigint
  status: ListingStatus
}

export type Holding = {
  listingId: number
  fractions: bigint
  redeemValue: bigint
  listing: Listing
}

export type HistoryType = 'buy' | 'buyout' | 'redeem' | 'withdraw'

export type HistoryEntry = {
  id: string
  type: HistoryType
  account: string
  fractions: bigint | null
  amount: bigint // wei
  date: Date
  txHash: string
}

// ordinea din enum-ul Status din contract
const statuses: ListingStatus[] = ['for-sale', 'sold-out', 'bought-out']

// RPC-ul de Sepolia acceptă cel mult 10000 de blocuri per eth_getLogs
const CHUNK_SIZE = 10000

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toListing(id: number, info: any): Listing {
  return {
    id,
    vault: info.vault,
    seller: info.seller,
    fractionToken: info.fractionToken,
    tokenId: info.tokenId,
    tokenURI: info.tokenURI,
    totalFractions: info.totalFractions,
    fractionsSold: info.fractionsSold,
    pricePerFraction: info.pricePerFraction,
    reservePrice: info.reservePrice,
    sellerProceeds: info.sellerProceeds,
    status: statuses[Number(info.status)],
  }
}

export async function fetchListings(): Promise<Listing[]> {
  const infos = await getFactory().getListings()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return infos.map((info: any, index: number) => toListing(index, info))
}

export async function fetchHoldings(user: string): Promise<Holding[]> {
  const holdings = await getFactory().getHoldings(user)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return holdings.map((h: any) => ({
    listingId: Number(h.listingId),
    fractions: h.fractions,
    redeemValue: h.redeemValue,
    listing: toListing(Number(h.listingId), h.listing),
  }))
}

function toEntry(log: EventLog, date: Date): HistoryEntry | null {
  const base = { id: `${log.transactionHash}-${log.index}`, date, txHash: log.transactionHash }
  const args = log.args

  switch (log.eventName) {
    case 'FractionsBought':
      return { ...base, type: 'buy', account: args.buyer, fractions: args.amount, amount: args.paid }
    case 'BuyoutCompleted':
      return { ...base, type: 'buyout', account: args.buyer, fractions: null, amount: args.price }
    case 'Redeemed':
      return { ...base, type: 'redeem', account: args.holder, fractions: args.fractions, amount: args.payout }
    case 'Withdrawn':
      return { ...base, type: 'withdraw', account: args.seller, fractions: null, amount: args.amount }
    default:
      return null
  }
}

export async function fetchHistory(vaultAddress: string): Promise<HistoryEntry[]> {
  const vault = getVault(vaultAddress)
  const latest = await readProvider.getBlockNumber()

  const requests = []
  for (let from = contractAddresses.deployBlock; from <= latest; from += CHUNK_SIZE) {
    requests.push(vault.queryFilter('*', from, Math.min(from + CHUNK_SIZE - 1, latest)))
  }
  const logs = (await Promise.all(requests)).flat()
  const events = logs.filter((log): log is EventLog => 'eventName' in log)

  // câte o cerere per bloc, chiar dacă are mai multe evenimente
  const blockNumbers = [...new Set(events.map((e) => e.blockNumber))]
  const dates = new Map<number, Date>()
  await Promise.all(
    blockNumbers.map(async (number) => {
      const block = await readProvider.getBlock(number)
      dates.set(number, new Date(Number(block?.timestamp ?? 0) * 1000))
    }),
  )

  return events
    .sort((a, b) => b.blockNumber - a.blockNumber || b.index - a.index)
    .map((e) => toEntry(e, dates.get(e.blockNumber)!))
    .filter((entry) => entry !== null)
}
