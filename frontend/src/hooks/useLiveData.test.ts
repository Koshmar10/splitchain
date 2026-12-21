import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useLiveData } from './useLiveData.ts'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

// subscribe fals: păstrăm callback-urile ca să putem declanșa evenimente din test
function makeSubscribe() {
  const stop = vi.fn()
  const handlers: { onEvent: () => void; onError: (e: unknown) => void }[] = []
  const subscribe = vi.fn((onEvent: () => void, onError: (e: unknown) => void) => {
    handlers.push({ onEvent, onError })
    return stop
  })
  return { subscribe, stop, handlers }
}

describe('useLiveData', () => {
  it('trece din loading în data', async () => {
    const { subscribe } = makeSubscribe()
    const load = vi.fn(async () => 'salut')
    const { result } = renderHook(() => useLiveData(load, subscribe))

    expect(result.current.loading).toBe(true)
    expect(result.current.data).toBeNull()
    await waitFor(() => expect(result.current.data).toBe('salut'))
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('arată o eroare în română când încărcarea eșuează', async () => {
    const { subscribe } = makeSubscribe()
    const load = vi.fn(async () => {
      throw new Error('rpc')
    })
    const { result } = renderHook(() => useLiveData(load, subscribe))

    await waitFor(() => expect(result.current.error).toContain('Nu am putut citi datele'))
    expect(result.current.loading).toBe(false)
    expect(result.current.data).toBeNull()
  })

  it('reîncarcă datele la un eveniment', async () => {
    const { subscribe, handlers } = makeSubscribe()
    let value = 1
    const load = vi.fn(async () => value)
    const { result } = renderHook(() => useLiveData(load, subscribe))
    await waitFor(() => expect(result.current.data).toBe(1))

    value = 2
    await act(async () => {
      handlers[0].onEvent()
    })
    await waitFor(() => expect(result.current.data).toBe(2))
  })

  it('un răspuns vechi sosit târziu nu îl suprascrie pe cel nou', async () => {
    const { subscribe, handlers } = makeSubscribe()
    const first = deferred<string>()
    const second = deferred<string>()
    const load = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { result } = renderHook(() => useLiveData(load, subscribe))

    await act(async () => {
      handlers[0].onEvent()
    })
    await act(async () => second.resolve('nou'))
    await waitFor(() => expect(result.current.data).toBe('nou'))
    await act(async () => first.resolve('vechi'))

    expect(result.current.data).toBe('nou')
  })

  it('ascunde datele vechi când se schimbă load', async () => {
    const { subscribe } = makeSubscribe()
    const next = deferred<string>()
    const loadA = async () => 'A'
    const loadB = () => next.promise
    const { result, rerender } = renderHook(({ load }) => useLiveData(load, subscribe), {
      initialProps: { load: loadA as () => Promise<string> },
    })
    await waitFor(() => expect(result.current.data).toBe('A'))

    rerender({ load: loadB })
    expect(result.current.data).toBeNull()
    expect(result.current.loading).toBe(true)

    await act(async () => next.resolve('B'))
    await waitFor(() => expect(result.current.data).toBe('B'))
  })

  it('păstrează datele când o reîncărcare eșuează, iar următoarea reușită șterge eroarea', async () => {
    const { subscribe, handlers } = makeSubscribe()
    const load = vi
      .fn<() => Promise<number>>()
      .mockResolvedValueOnce(1)
      .mockRejectedValueOnce(new Error('rpc'))
      .mockResolvedValue(3)
    const { result } = renderHook(() => useLiveData(load, subscribe))
    await waitFor(() => expect(result.current.data).toBe(1))

    await act(async () => {
      handlers[0].onEvent()
    })
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.data).toBe(1)

    await act(async () => {
      handlers[0].onEvent()
    })
    await waitFor(() => expect(result.current.data).toBe(3))
    expect(result.current.error).toBeNull()
  })

  it('arată eroarea când abonarea eșuează', async () => {
    const { subscribe, handlers } = makeSubscribe()
    const load = async () => 1
    const { result } = renderHook(() => useLiveData(load, subscribe))
    await waitFor(() => expect(result.current.data).toBe(1))

    await act(async () => handlers[0].onError(new Error('ws')))
    expect(result.current.error).not.toBeNull()
    expect(result.current.data).toBe(1)
  })

  it('se dezabonează la unmount și nu mai setează nimic', async () => {
    const { subscribe, stop } = makeSubscribe()
    const pending = deferred<string>()
    const load = () => pending.promise
    const { unmount } = renderHook(() => useLiveData(load, subscribe))

    unmount()
    expect(stop).toHaveBeenCalledTimes(1)
    await act(async () => pending.resolve('târziu'))
  })

  it('reload după o eroare încearcă din nou', async () => {
    const { subscribe } = makeSubscribe()
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('rpc')).mockResolvedValue('ok')
    const { result } = renderHook(() => useLiveData(load, subscribe))
    await waitFor(() => expect(result.current.error).not.toBeNull())

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.data).toBe('ok'))
    expect(result.current.error).toBeNull()
    expect(subscribe).toHaveBeenCalledTimes(2)
  })
})
