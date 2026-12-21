import { beforeEach, describe, expect, it, vi } from 'vitest'
import { contractAddresses } from '../config/contracts.ts'
import { chain, contractAt, resetChain } from '../test/fakeChain.ts'
import { fetchHistory } from './data.ts'

vi.mock('./client.ts', async () => (await import('../test/fakeChain.ts')).clientMock)

const start = contractAddresses.deployBlock
const queryFilter = () => contractAt('0xVault').queryFilter

const log = (eventName: string, args: Record<string, unknown>, blockNumber: number, index = 0) => ({
  eventName,
  args,
  blockNumber,
  index,
  transactionHash: `0xtx${blockNumber}`,
})

beforeEach(() => {
  resetChain()
  vi.clearAllMocks()
})

describe('fetchHistory', () => {
  it('exact 10000 de blocuri înseamnă o singură cerere', async () => {
    chain.latestBlock = start + 9999
    await fetchHistory('0xVault')

    expect(queryFilter()).toHaveBeenCalledTimes(1)
    expect(queryFilter()).toHaveBeenCalledWith('*', start, start + 9999)
  })

  it('10001 blocuri înseamnă două cereri, fără gol și fără suprapunere', async () => {
    chain.latestBlock = start + 10000
    await fetchHistory('0xVault')

    expect(queryFilter()).toHaveBeenCalledTimes(2)
    expect(queryFilter()).toHaveBeenNthCalledWith(1, '*', start, start + 9999)
    expect(queryFilter()).toHaveBeenNthCalledWith(2, '*', start + 10000, start + 10000)
  })

  it('mapează cele patru evenimente și le ordonează de la cel mai nou', async () => {
    chain.latestBlock = start + 20000
    chain.timestamps = { [start + 1]: 1000, [start + 10500]: 2000, [start + 15000]: 3000 }
    chain.logs = [
      log('Withdrawn', { seller: '0xSeller', amount: 4n }, start + 15000, 1),
      log('FractionsBought', { buyer: '0xAna', amount: 3n, paid: 30n, fractionsSold: 3n }, start + 1),
      log('Redeemed', { holder: '0xAna', fractions: 3n, payout: 50n }, start + 15000, 0),
      log('BuyoutCompleted', { buyer: '0xBob', price: 100n, sellerShare: 90n }, start + 10500),
    ]

    const history = await fetchHistory('0xVault')

    expect(history.map((e) => e.type)).toEqual(['withdraw', 'redeem', 'buyout', 'buy'])
    expect(history[0]).toMatchObject({ account: '0xSeller', fractions: null, amount: 4n })
    expect(history[1]).toMatchObject({ account: '0xAna', fractions: 3n, amount: 50n })
    expect(history[2]).toMatchObject({ account: '0xBob', fractions: null, amount: 100n })
    expect(history[3]).toMatchObject({ account: '0xAna', fractions: 3n, amount: 30n, txHash: `0xtx${start + 1}` })
    expect(history[3].date).toEqual(new Date(1000 * 1000))
    expect(new Set(history.map((e) => e.id)).size).toBe(4)
  })

  it('cere data fiecărui bloc o singură dată', async () => {
    const { clientMock } = await import('../test/fakeChain.ts')
    chain.latestBlock = start + 5
    chain.logs = [
      log('Redeemed', { holder: '0xAna', fractions: 1n, payout: 1n }, start + 2, 0),
      log('Withdrawn', { seller: '0xSeller', amount: 1n }, start + 2, 1),
    ]

    await fetchHistory('0xVault')
    expect(clientMock.readProvider.getBlock).toHaveBeenCalledTimes(1)
  })
})
