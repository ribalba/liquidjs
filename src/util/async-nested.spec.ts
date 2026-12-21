import { toPromise } from './async'

describe('toPromise() with nested generators', () => {
  function * fail (): Generator<unknown, unknown, unknown> {
    throw new Error('fail')
  }
  function * nest (depth: number, leaf: () => unknown): Generator<unknown, unknown, unknown> {
    return depth ? yield nest(depth - 1, leaf) : yield leaf()
  }

  it('should pass a value through many levels', async () => {
    expect(await toPromise(nest(20000, () => 'leaf'))).toBe('leaf')
  })
  it('should pass a promised value through many levels', async () => {
    expect(await toPromise(nest(100, () => Promise.resolve('leaf')))).toBe('leaf')
  })
  it('should pass an error through many levels', async () => {
    await expect(toPromise(nest(100, fail))).rejects.toThrow('fail')
  })
  it('should pass a rejection through many levels', async () => {
    await expect(toPromise(nest(100, () => Promise.reject(new Error('rejected'))))).rejects.toThrow('rejected')
  })
  it('should run catch and finally on every level and then continue', async () => {
    const log: string[] = []
    function * inner () {
      try {
        yield nest(3, fail)
      } finally {
        log.push('finally')
      }
    }
    function * outer (): Generator<unknown, unknown, unknown> {
      try {
        yield inner()
      } catch (err) {
        log.push((err as Error).message)
      }
      log.push((yield Promise.resolve('promise')) as string)
      return yield nest(3, () => 'done')
    }
    expect(await toPromise(outer())).toBe('done')
    expect(log).toEqual(['finally', 'fail', 'promise'])
  })
  it('should resolve a returned generator', async () => {
    function * returning () { return nest(3, () => Promise.resolve('leaf')) }
    function * outer (): Generator<unknown, unknown, unknown> { return [yield returning()] }
    expect(await toPromise(outer())).toEqual(['leaf'])
  })
  it('should use the error of a returned generator or promise as the value', async () => {
    function * returning (val: unknown) { return val }
    function * outer (val: unknown): Generator<unknown, unknown, unknown> { return [yield returning(val)] }
    expect(await toPromise(outer(fail()))).toEqual([new Error('fail')])
    expect(await toPromise(outer(Promise.reject(new Error('rejected'))))).toEqual([new Error('rejected')])
  })
  it('should keep the order of side effects', async () => {
    const log: number[] = []
    function * step (n: number) { log.push(n); yield Promise.resolve(); log.push(n + 1) }
    function * outer () { yield step(1); log.push(3); yield step(4) }
    await toPromise(outer())
    expect(log).toEqual([1, 2, 3, 4, 5])
  })
})
