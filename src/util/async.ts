import { isPromise, isIterator } from './underscore'

export type LiquidAsync<F extends (...args: any[]) => any> =
  (sync: boolean, ...args: Parameters<F>) => ReturnType<F> | Promise<ReturnType<F>>

export function toLiquidAsync<F extends (...args: any[]) => any> (
  asyncFn: (...args: Parameters<F>) => Promise<ReturnType<F>>,
  syncFn?: F
): LiquidAsync<F> {
  const syncImpl = syncFn || asyncFn as any
  return (sync: boolean, ...args: any[]) => {
    return sync ? syncImpl(...args as Parameters<F>) : asyncFn(...args as Parameters<F>)
  }
}

// convert an async iterator to a Promise
export async function toPromise<T> (val: Generator<unknown, T, unknown> | Promise<T> | T): Promise<T> {
  if (!isIterator(val)) return val
  // generators waiting for the current one, `undefined` for those already returned
  const callers: (Generator<unknown, unknown, unknown> | undefined)[] = []
  let current = val as Generator<unknown, unknown, unknown>
  let value: unknown
  let next: 'next' | 'throw' = 'next'
  while (true) {
    let done = true
    let failed = false
    try {
      const state = current[next](value)
      done = !!state.done
      value = state.value
    } catch (err) {
      failed = true
      value = err
    }
    next = 'next'
    if (!failed) {
      try {
        if (isIterator(value)) {
          callers.push(done ? undefined : current)
          current = value as Generator<unknown, unknown, unknown>
          value = undefined
          continue
        }
        if (isPromise(value)) value = await value
      } catch (err) {
        if (!done) next = 'throw'
        value = err
      }
      if (!done) continue
    }
    let caller: Generator<unknown, unknown, unknown> | undefined
    while (!caller) {
      if (!callers.length) {
        if (failed) throw value
        return value as T
      }
      caller = callers.pop()
      // an error in a returned generator becomes the return value
      if (!caller) failed = false
    }
    current = caller
    if (failed) next = 'throw'
  }
}

// convert an async iterator to a value in a synchronous manner
export function toValueSync<T> (val: Generator<unknown, T, unknown> | T): T {
  if (!isIterator(val)) return val
  let value: any
  let done = false
  let next: 'next' | 'throw' = 'next'
  do {
    const state = val[next](value)
    done = !!state.done
    value = state.value
    next = 'next'
    if (isIterator(value)) {
      try {
        value = toValueSync(value)
      } catch (err) {
        next = 'throw'
        value = err
      }
    }
  } while (!done)
  return value
}
