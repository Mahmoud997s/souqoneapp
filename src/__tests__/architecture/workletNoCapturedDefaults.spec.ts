/**
 * Guard: no worklet in the app reads a captured module value in its parameter
 * list (for example a default parameter). On the UI thread the parameters are
 * set before the worklet reads its captured values, so it throws a
 * ReferenceError there, and one error in the UI frame queue stops every
 * animation in the app (Dec 14: the FPS counter froze the cards' entry, which
 * left sliders and rows blank). In Jest the same code runs fine, so this guard
 * reads the code the phone runs.
 */
import fs from 'fs'
import path from 'path'
import { capturedNamesInParams, compileWorklets } from './workletUiRuntime'

const SRC = path.resolve(__dirname, '../..')

function filesWithWorklets(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (e.name !== '__tests__' && e.name !== '_parked') filesWithWorklets(p, out)
    } else if (/\.(ts|tsx)$/.test(e.name) && !/\.(spec|test)\./.test(e.name)) {
      const s = fs.readFileSync(p, 'utf8')
      if (s.includes("'worklet'") || /useAnimated\w+\(|useFrameCallback\(|useDerivedValue\(/.test(s)) out.push(p)
    }
  }
  return out
}

describe('worklets on the UI thread', () => {
  it('finds the worklets it checks', () => {
    const files = filesWithWorklets(SRC)
    expect(files.length).toBeGreaterThan(20)
    expect(files.some((f) => f.endsWith(path.join('utils', 'homeHeaderMotion.ts')))).toBe(true)
  })

  it('no worklet reads a captured value in its parameters', () => {
    const problems: string[] = []
    let count = 0
    for (const file of filesWithWorklets(SRC)) {
      for (const w of compileWorklets(file)) {
        count += 1
        const names = capturedNamesInParams(w)
        if (names.length) problems.push(`${path.relative(SRC, file)} ${w.name}(${w.params}) reads ${names.join(', ')}`)
      }
    }
    expect(count).toBeGreaterThan(100)
    expect(problems).toEqual([])
  }, 120_000)
})
