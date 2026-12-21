import { FS } from './fs'
import { assert } from '../util'
import { toLiquidAsync } from '../util/async'

export interface LoaderOptions {
  fs: FS;
  extname: string;
  root: string[];
  partials: string[];
  layouts: string[];
  relativeReference: boolean;
}
export enum LookupType {
  Partials = 'partials',
  Layouts = 'layouts',
  Root = 'root'
}

const contains = toLiquidAsync(
  (fs: FS, dir: string, file: string) => fs.contains ? fs.contains(dir, file) : Promise.resolve(true),
  (fs: FS, dir: string, file: string) => fs.containsSync ? fs.containsSync(dir, file) : true
)

const existsAsync = (fs: FS, file: string) => fs.exists ? fs.exists(file) : Promise.resolve(false)
const exists = toLiquidAsync(
  existsAsync,
  (fs: FS, file: string) => fs.existsSync ? fs.existsSync(file) : existsAsync(fs, file) as unknown as boolean
)

export class Loader {
  private options: LoaderOptions

  constructor (options: LoaderOptions) {
    this.options = options
    if (options.relativeReference) assert(options.fs.sep, '`fs.sep` is required for relative reference')
  }

  public shouldLoadRelative (referencedFile: string): boolean {
    const { relativeReference, fs } = this.options
    return relativeReference && ['.' + fs.sep, '..' + fs.sep, './', '../'].some(prefix => referencedFile.startsWith(prefix))
  }

  public * lookup (file: string, type: LookupType, sync?: boolean, currentFile?: string): Generator<unknown, string, string> {
    const dirs = this.options[type]
    const { fs } = this.options
    for (const filepath of this.candidates(file, dirs, currentFile)) {
      let allowed = false
      for (const dir of dirs) {
        if (yield contains(!!sync, fs, dir, filepath)) { allowed = true; break }
      }
      if (!allowed) continue
      if (yield exists(!!sync, fs, filepath)) return filepath
    }
    throw this.lookupError(file, dirs)
  }

  public * candidates (file: string, dirs: string[], currentFile?: string) {
    const { fs, extname } = this.options

    if (this.shouldLoadRelative(file) && currentFile) {
      const referenced = fs.resolve(this.dirname(currentFile), file, extname)
      yield referenced
    }
    for (const dir of dirs) {
      const referenced = fs.resolve(dir, file, extname)
      yield referenced
    }

    if (fs.fallback !== undefined) {
      const filepath = fs.fallback(file)
      if (filepath !== undefined) yield filepath
    }
  }

  private dirname (path: string) {
    const fs = this.options.fs
    assert(fs.dirname, '`fs.dirname` is required for relative reference')
    return fs.dirname!(path)
  }

  private lookupError (file: string, roots: string[]) {
    const err = new Error('ENOENT') as any
    err.message = `ENOENT: Failed to lookup "${file}" in "${roots}"`
    err.code = 'ENOENT'
    return err
  }
}
