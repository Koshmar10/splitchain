import { fetchListings } from '../contracts/data.ts'
import { subscribeToListings } from '../contracts/events.ts'
import { useLiveData } from './useLiveData.ts'

export function useListings() {
  return useLiveData(fetchListings, subscribeToListings)
}
