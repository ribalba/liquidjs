import * as fs from './fs-impl'
import { join } from 'path'
import { mkdirSync, mkdtempSync, writeFileSync, symlinkSync, rmSync } from 'fs'
import { tmpdir } from 'os'

const describeWithSymlink = process.platform !== 'win32' ? describe : describe.skip

describeWithSymlink('fs-impl containment', () => {
  let dir: string
  let root: string
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'liquid-contains-'))
    root = join(dir, 'root')
    mkdirSync(root)
    mkdirSync(join(dir, 'root-sibling'))
    writeFileSync(join(root, 'file.liquid'), 'x')
    writeFileSync(join(dir, 'root-sibling', 'file.liquid'), 'x')
    symlinkSync(join(root, 'file.liquid'), join(root, 'inside.liquid'))
    symlinkSync(join(dir, 'root-sibling'), join(root, 'outside'))
    symlinkSync(root, join(dir, 'linked-root'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  const check = async (root: string, file: string, expected: boolean) => {
    expect(await fs.contains(root, file)).toBe(expected)
    expect(fs.containsSync(root, file)).toBe(expected)
  }

  it('should allow a symlink to a file inside root', () => check(root, join(root, 'inside.liquid'), true))
  it('should allow a file when root is a symlink', () => check(join(dir, 'linked-root'), join(root, 'file.liquid'), true))
  it('should reject a file below a directory symlink to outside', () => check(root, join(root, 'outside', 'file.liquid'), false))
  it('should reject a sibling directory with the same prefix', () => check(root, join(dir, 'root-sibling', 'file.liquid'), false))
  it('should reject a missing file', () => check(root, join(root, 'missing.liquid'), false))
  it('should reject when root is missing', () => check(join(dir, 'missing'), join(root, 'file.liquid'), false))
})
