import { useCallback } from 'react'
import { fetchHoldings } from '../contracts/data.ts'
import { subscribeToListings } from '../contracts/events.ts'
import { useLiveData } from './useLiveData.ts'

const noSubscription = () => () => {}

export function useHoldings(address: string | null) {
  const load = useCallback(() => (address ? fetchHoldings(address) : Promise.resolve([])), [address])
  const subscribe = address ? subscribeToListings : noSubscription
  return useLiveData(load, subscribe)
}
