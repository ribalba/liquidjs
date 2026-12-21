import { Tokenizer } from './tokenizer'

describe('Tokenizer delimiter scan', () => {
  const texts = (input: string, range?: [number, number]) =>
    new Tokenizer(input, undefined, undefined, range).readTopLevelTokens().map(token => token.getText())

  it('should accept a tag end that overlaps the tag begin', () => {
    expect(() => texts('{%}')).toThrow('illegal tag syntax')
  })
  it('should not match an end delimiter that crosses the range end', () => {
    const tokenizer = new Tokenizer('a%}', undefined, undefined, [0, 2])
    expect(tokenizer.readTo('%}')).toBe(-1)
    expect(tokenizer.p).toBe(2)
  })
  it('should not read static text past the range end', () => {
    expect(texts('foo {{ bar }}', [0, 3])).toEqual(['foo'])
  })
  it('should move to the end when the delimiter is missing', () => {
    const tokenizer = new Tokenizer('foo')
    expect(tokenizer.readTo('%}')).toBe(-1)
    expect(tokenizer.p).toBe(3)
  })
  it('should split templates with only outputs', () => {
    expect(texts('a{{b}}c{{d}}e')).toEqual(['a', '{{b}}', 'c', '{{d}}', 'e'])
  })
  it('should split templates with only tags', () => {
    expect(texts('a{%b%}c{%d%}e')).toEqual(['a', '{%b%}', 'c', '{%d%}', 'e'])
  })
  it('should ignore delimiters inside raw and find those after it', () => {
    expect(texts('a{%raw%}{{b}}{%c%}{%endraw%}d{{e}}f{%g%}'))
      .toEqual(['a', '{%raw%}', '{{b}}{%c%}', '{%endraw%}', 'd', '{{e}}', 'f', '{%g%}'])
  })
})
