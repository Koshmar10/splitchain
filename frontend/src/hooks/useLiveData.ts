import { useEffect, useState } from 'react'

const loadError = 'Nu am putut citi datele de pe blockchain. Verifică conexiunea și încearcă din nou.'

type Subscribe = (onEvent: () => void, onError: (error: unknown) => void) => () => void

type State<T> = {
  load: () => Promise<T> // funcția căreia îi aparțin datele
  data: T | null
  error: string | null
  done: boolean
}

export function useLiveData<T>(load: () => Promise<T>, subscribe: Subscribe) {
  const [state, setState] = useState<State<T>>({ load, data: null, error: null, done: false })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    let lastRequest = 0

    // la eroare păstrăm datele vechi, dar doar dacă sunt ale aceleiași funcții load
    const fail = () => {
      if (!active) return
      setState((prev) => ({ load, data: prev.load === load ? prev.data : null, error: loadError, done: true }))
    }

    const refresh = async () => {
      const request = ++lastRequest
      try {
        const data = await load()
        if (active && request === lastRequest) setState({ load, data, error: null, done: true })
      } catch {
        if (request === lastRequest) fail()
      }
    }

    const stop = subscribe(refresh, fail)
    void refresh()

    return () => {
      active = false
      stop()
    }
  }, [load, subscribe, attempt])

  const isCurrent = state.load === load
  return {
    data: isCurrent ? state.data : null,
    loading: !isCurrent || !state.done,
    error: isCurrent ? state.error : null,
    reload: () => setAttempt((n) => n + 1),
  }
}
