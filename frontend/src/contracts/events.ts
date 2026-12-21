import type { Contract } from 'ethers'
import { getFactory, getToken, getVault } from './client.ts'
import { fetchListings } from './data.ts'

type Handler = (...args: unknown[]) => void

// contract.on e async: oprirea așteaptă înregistrarea, altfel listener-ul ar rămâne agățat (StrictMode).
function listen(contract: Contract, event: string, handler: Handler, onError: (error: unknown) => void) {
  const ready = contract.on(event, handler).catch(onError)

  return () => {
    void ready.then(() => contract.off(event, handler)).catch(onError)
  }
}

export function subscribeToVault(vault: string, onEvent: () => void, onError: (error: unknown) => void) {
  return listen(getVault(vault), '*', onEvent, onError)
}

export function subscribeToListings(onEvent: () => void, onError: (error: unknown) => void) {
  let stopped = false
  const stops: Array<() => void> = []
  const watched = new Set<string>()

  function watch(vault: string, fractionToken: string) {
    if (watched.has(vault)) return
    watched.add(vault)
    stops.push(listen(getVault(vault), '*', onEvent, onError))
    stops.push(listen(getToken(fractionToken), 'Transfer', onEvent, onError))
  }

  stops.push(
    listen(
      getFactory(),
      'ListingCreated',
      (_listingId, _seller, vault, fractionToken) => {
        if (stopped) return
        watch(vault as string, fractionToken as string)
        onEvent()
      },
      onError,
    ),
  )

  fetchListings()
    .then((listings) => {
      if (stopped) return
      listings.forEach((listing) => watch(listing.vault, listing.fractionToken))
      // o schimbare dintre prima încărcare și abonare nu trebuie pierdută
      onEvent()
    })
    .catch((error) => {
      if (!stopped) onError(error)
    })

  return () => {
    stopped = true
    stops.forEach((stop) => stop())
  }
}
