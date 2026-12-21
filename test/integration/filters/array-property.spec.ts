import { Liquid } from '../../../src'

describe('property filters', () => {
  const engine = new Liquid()

  describe('lists with mixed items', () => {
    const items = () => [
      { id: 1, a: 1 }, { id: 2, a: Promise.resolve(1) }, { id: 3, a: Promise.resolve(2) }, { id: 4, a: 1 }, null, 'x', 5
    ]
    const render = (src: string) => engine.parseAndRender(src, { items: items() })

    it('should filter with where', async () => {
      expect(await render('{{ items | where: "a", 1 | map: "id" | join }}')).toBe('1 2 4')
    })
    it('should filter with reject', async () => {
      expect(await render('{{ items | reject: "a", 1 | size }}')).toBe('4')
    })
    it('should group with group_by', async () => {
      expect(await render('{% assign g = items | group_by: "a" %}{% for i in g %}{{ i.name }}:{{ i.items.size }} {% endfor %}')).toBe('1:3 2:1 :3 ')
    })
    it('should search with find_index and has', async () => {
      expect(await render('{{ items | find_index: "a", 2 }} {{ items | has: "a", 3 }}')).toBe('2 false')
    })
    it('should read properties of scalar items', async () => {
      expect(await engine.parseAndRender('{{ words | where: "length", 2 | join }}', { words: ['a', 'bc', null, 'de', 2] })).toBe('bc de')
    })
  })

  describe('nested property paths', () => {
    const items = [{ id: 1, b: { c: 3 } }, { id: 2, b: { c: 1 } }, { id: 3, b: { c: 3 } }, { id: 4, b: {} }]
    const cases: [string, string][] = [
      ['sort: "b.c" | map: "id" | join', '2 1 3 4'],
      ['compact: "b.c" | map: "id" | join', '1 2 3'],
      ['uniq: "b.c" | map: "id" | join', '1 2 4'],
      ['map: "b.c" | json', '[3,1,3,null]'],
      ['sum: "b.c"', '7'],
      ['where: "b.c", 3 | map: "id" | join', '1 3']
    ]
    it.each(cases)('should support %s', async (filters, expected) => {
      expect(await engine.parseAndRender(`{{ items | ${filters} }}`, { items })).toBe(expected)
      expect(engine.parseAndRenderSync(`{{ items | ${filters} }}`, { items })).toBe(expected)
    })
  })

  it.each(['sort', 'map', 'sum', 'compact', 'uniq', 'where', 'group_by'])('should support an empty list in %s', async (name) => {
    expect(await engine.parseAndRender(`{{ items | ${name}: "a.b" | join }}`, { items: [] })).toBe(name === 'sum' ? '0' : '')
  })
})
