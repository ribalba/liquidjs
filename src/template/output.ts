import { Value } from './value'
import { Arguments, Template, TemplateImpl } from '../template'
import { Context } from '../context/context'
import { Emitter } from '../emitters/emitter'
import { OutputToken } from '../tokens/output-token'
import { Tokenizer } from '../parser'
import { Liquid } from '../liquid'
import { Filter } from './filter'
import { FilterToken } from '../tokens'
import { toValue, isPromise, isIterator } from '../util'

export class Output extends TemplateImpl<OutputToken> implements Template {
  value: Value
  public constructor (token: OutputToken, liquid: Liquid) {
    super(token)
    const tokenizer = new Tokenizer(token.input, liquid.options.operators, token.file, token.contentRange, liquid.options.groupedExpressions)
    this.value = new Value(tokenizer.readFilteredValue(), liquid)
    const filters = this.value.filters
    const outputEscape = liquid.options.outputEscape
    if (!filters[filters.length - 1]?.raw && outputEscape) {
      const token = new FilterToken(toString.call(outputEscape), [], '', 0, 0)
      filters.push(new Filter(token, outputEscape, liquid))
    }
  }
  /**
   * Writes the value, or returns a generator that writes it when a Promise or iterator is met.
   */
  public render (ctx: Context, emitter: Emitter): unknown {
    const val = this.value.value(ctx, false)
    if (isPromise(val) || isIterator(val)) return this.resume(val, emitter)
    return this.write(toValue(val), emitter)
  }
  private * resume (pending: unknown, emitter: Emitter): Generator<unknown, unknown, unknown> {
    return yield this.write(toValue(yield pending), emitter)
  }
  private write (val: unknown, emitter: Emitter): unknown {
    return isPromise(val) ? this.writePending(val, emitter) : emitter.write(val)
  }
  private * writePending (pending: unknown, emitter: Emitter): Generator<unknown, void, unknown> {
    emitter.write(yield pending)
  }

  public * arguments (): Arguments {
    yield this.value
  }
}
