import { Liquid, Drop } from '../../../src'

describe('errors in pending outputs', () => {
  class RejectingDrop extends Drop {
    async valueOf () {
      throw new Error('valueOf failed')
    }
  }
  const engine = new Liquid()

  it('should reject when valueOf() rejects', async () => {
    await expect(engine.parseAndRender('a{{ drop }}b', { drop: new RejectingDrop() })).rejects.toThrow('valueOf failed')
  })
  it('should reject when valueOf() of a promised drop rejects', async () => {
    await expect(engine.parseAndRender('a{{ drop }}b', { drop: Promise.resolve(new RejectingDrop()) })).rejects.toThrow('valueOf failed')
  })
  it('should reject when the value rejects', async () => {
    const value = () => Promise.reject(new Error('value failed'))
    await expect(engine.parseAndRender('a{{ value }}b', { value })).rejects.toThrow('value failed')
  })
  it('should keep the order of pending and direct outputs', async () => {
    const html = await engine.parseAndRender('a{{ slow }}b{{ fast }}c', { slow: Promise.resolve('S'), fast: 'F' })
    expect(html).toBe('aSbFc')
  })
})
