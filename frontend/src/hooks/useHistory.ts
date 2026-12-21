import { useCallback } from 'react'
import { fetchHistory } from '../contracts/data.ts'
import { subscribeToVault } from '../contracts/events.ts'
import { useLiveData } from './useLiveData.ts'

const noSubscription = () => () => {}

export function useHistory(vault: string | null) {
  const load = useCallback(() => (vault ? fetchHistory(vault) : Promise.resolve([])), [vault])
  const subscribe = useCallback(
    (onEvent: () => void, onError: (error: unknown) => void) =>
      vault ? subscribeToVault(vault, onEvent, onError) : noSubscription(),
    [vault],
  )
  return useLiveData(load, subscribe)
}
