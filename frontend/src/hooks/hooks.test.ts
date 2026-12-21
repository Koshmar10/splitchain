import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buyFractions,
  chain,
  clientMock,
  contractAt,
  factory,
  makeInfo,
  resetChain,
  tokenAddress,
  vaultAddress,
  type FakeContract,
} from '../test/fakeChain.ts'
import { useHistory } from './useHistory.ts'
import { useHoldings } from './useHoldings.ts'
import { useListings } from './useListings.ts'

vi.mock('../contracts/client.ts', async () => (await import('../test/fakeChain.ts')).clientMock)

const totalListeners = () => [...chain.contracts.values()].reduce((sum, c) => sum + c.listenerCount(), 0)

beforeEach(() => {
  resetChain()
  vi.clearAllMocks()
})

describe('useListings', () => {
  beforeEach(() => {
    chain.listings = [makeInfo(0), makeInfo(1)]
  })

  it('citește listările', async () => {
    const { result } = renderHook(() => useListings())
    await waitFor(() => expect(result.current.data).toHaveLength(2))
    expect(result.current.data![1]).toMatchObject({ id: 1, status: 'for-sale', fractionsSold: 0n })
  })

  it('o cumpărare a altcuiva actualizează fractionsSold fără remount', async () => {
    const { result } = renderHook(() => useListings())
    await waitFor(() => expect(totalListeners()).toBe(5))
    await waitFor(() => expect(result.current.data).toHaveLength(2))

    await act(async () => buyFractions(1, 30n))

    await waitFor(() => expect(result.current.data![1].fractionsSold).toBe(30n))
    expect(result.current.data![0].fractionsSold).toBe(0n)
  })

  it('o listare nouă apare, iar cumpărările ei ulterioare se văd', async () => {
    const { result } = renderHook(() => useListings())
    await waitFor(() => expect(totalListeners()).toBe(5))

    chain.listings.push(makeInfo(2))
    await act(async () => factory().emit('ListingCreated', 2n, '0xSeller', vaultAddress(2), tokenAddress(2)))
    await waitFor(() => expect(result.current.data).toHaveLength(3))

    await act(async () => buyFractions(2, 5n))
    await waitFor(() => expect(result.current.data![2].fractionsSold).toBe(5n))
  })

  it('nu se abonează de două ori la același vault', async () => {
    renderHook(() => useListings())
    await waitFor(() => expect(totalListeners()).toBe(5))

    await act(async () => factory().emit('ListingCreated', 1n, '0xSeller', vaultAddress(1), tokenAddress(1)))
    expect(totalListeners()).toBe(5)
  })

  it('șterge toți listener-ii la unmount', async () => {
    const { unmount } = renderHook(() => useListings())
    await waitFor(() => expect(totalListeners()).toBe(5))

    unmount()
    await waitFor(() => expect(totalListeners()).toBe(0))
  })

  it('șterge listener-ii și dacă unmount-ul vine înainte ca on să se termine', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    const all = [factory(), ...[0, 1].flatMap((i) => [contractAt(vaultAddress(i)), contractAt(tokenAddress(i))])]
    all.forEach((c: FakeContract) => (c.gate = gate))

    const { unmount } = renderHook(() => useListings())
    await waitFor(() => expect(factory().on).toHaveBeenCalled())
    unmount()
    release()

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(totalListeners()).toBe(0)
  })

  it('nu atașează nimic pe vault-uri dacă e oprit înainte ca fetchListings să răspundă', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    factory().getListings.mockImplementation(() => gate.then(() => chain.listings))

    const { unmount } = renderHook(() => useListings())
    unmount()
    release()
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })

    expect(contractAt(vaultAddress(0)).on).not.toHaveBeenCalled()
    expect(totalListeners()).toBe(0)
  })

  it('arată o eroare când citirea listărilor eșuează', async () => {
    factory().getListings.mockRejectedValue(new Error('rpc'))
    const { result } = renderHook(() => useListings())
    await waitFor(() => expect(result.current.error).toContain('Nu am putut citi datele'))
  })
})

describe('useHoldings', () => {
  const holding = (fractions: bigint) => ({
    listingId: 0n,
    fractions,
    redeemValue: fractions * 10n,
    listing: makeInfo(0),
  })

  beforeEach(() => {
    chain.listings = [makeInfo(0)]
    chain.holdings = { '0xAna': [holding(5n)], '0xBob': [holding(7n)] }
  })

  it('fără adresă întoarce o listă goală și nu apelează blockchain-ul', async () => {
    const { result } = renderHook(() => useHoldings(null))
    await waitFor(() => expect(result.current.data).toEqual([]))

    expect(clientMock.getFactory().getHoldings).not.toHaveBeenCalled()
    expect(totalListeners()).toBe(0)
  })

  it('citește deținerile utilizatorului', async () => {
    const { result } = renderHook(() => useHoldings('0xAna'))
    await waitFor(() => expect(result.current.data).toHaveLength(1))
    expect(result.current.data![0]).toMatchObject({ listingId: 0, fractions: 5n, redeemValue: 50n })
  })

  it('la schimbarea contului nu arată deținerile vechi', async () => {
    const { result, rerender } = renderHook(({ address }) => useHoldings(address), {
      initialProps: { address: '0xAna' },
    })
    await waitFor(() => expect(result.current.data![0].fractions).toBe(5n))

    rerender({ address: '0xBob' })
    expect(result.current.data).toBeNull()
    await waitFor(() => expect(result.current.data![0].fractions).toBe(7n))
  })

  it('un Transfer pe token actualizează deținerile', async () => {
    const { result } = renderHook(() => useHoldings('0xAna'))
    await waitFor(() => expect(totalListeners()).toBe(3))
    await waitFor(() => expect(result.current.data![0].fractions).toBe(5n))

    chain.holdings['0xAna'] = [holding(9n)]
    await act(async () => contractAt(tokenAddress(0)).emit('Transfer', '0xX', '0xAna', 4n))

    await waitFor(() => expect(result.current.data![0].fractions).toBe(9n))
  })

  it('șterge listener-ii la unmount', async () => {
    const { unmount } = renderHook(() => useHoldings('0xAna'))
    await waitFor(() => expect(totalListeners()).toBe(3))
    unmount()
    await waitFor(() => expect(totalListeners()).toBe(0))
  })
})

describe('useHistory', () => {
  const log = (eventName: string, args: Record<string, unknown>, blockNumber: number, index = 0) => ({
    eventName,
    args,
    blockNumber,
    index,
    transactionHash: `0xtx${blockNumber}`,
  })

  beforeEach(() => {
    chain.timestamps = { 10: 1000, 20: 2000 }
    chain.logs = [log('FractionsBought', { buyer: '0xAna', amount: 3n, paid: 30n, fractionsSold: 3n }, 10)]
  })

  it('fără vault întoarce o listă goală și nu citește nimic', async () => {
    const { result } = renderHook(() => useHistory(null))
    await waitFor(() => expect(result.current.data).toEqual([]))
    expect(clientMock.readProvider.getBlockNumber).not.toHaveBeenCalled()
  })

  it('o cumpărare nouă apare în istoric fără remount', async () => {
    const { result } = renderHook(() => useHistory(vaultAddress(0)))
    await waitFor(() => expect(result.current.data).toHaveLength(1))
    await waitFor(() => expect(contractAt(vaultAddress(0)).listenerCount()).toBe(1))

    chain.logs.push(log('Redeemed', { holder: '0xAna', fractions: 3n, payout: 50n }, 20))
    await act(async () => contractAt(vaultAddress(0)).emit('Redeemed'))

    await waitFor(() => expect(result.current.data).toHaveLength(2))
    expect(result.current.data![0].type).toBe('redeem')
  })

  it('șterge listener-ul la unmount', async () => {
    const { unmount } = renderHook(() => useHistory(vaultAddress(0)))
    await waitFor(() => expect(contractAt(vaultAddress(0)).listenerCount()).toBe(1))
    unmount()
    await waitFor(() => expect(contractAt(vaultAddress(0)).listenerCount()).toBe(0))
  })
})
