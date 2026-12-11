import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

/** Live app source: `app/` and `src/`, without tests and without the parked (not shipped) code. */
function liveSourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return ['node_modules', '_parked', '__tests__', '__snapshots__'].includes(entry.name) ? [] : liveSourceFiles(full)
    }
    const isSource = /\.(ts|tsx)$/.test(entry.name)
    const isTest = /\.(spec|test)\.(ts|tsx)$/.test(entry.name)
    return isSource && !isTest ? [full] : []
  })
}

/**
 * The cards never read `showChips` (pills always render, `maxChips` caps them), so the prop and
 * every place that passes it are gone. This keeps it from coming back as a prop that does nothing.
 */
describe('Cards have no `showChips` prop', () => {
  it('no live source file mentions showChips', () => {
    const offenders = [path.join(ROOT, 'app'), path.join(ROOT, 'src')]
      .flatMap(liveSourceFiles)
      .flatMap((file) =>
        fs
          .readFileSync(file, 'utf8')
          .split('\n')
          .map((line, index) => ({ line, at: `${path.relative(ROOT, file)}:${index + 1}` }))
          .filter(({ line }) => /\bshowChips\b/.test(line))
          .map(({ at }) => at)
      )
    expect(offenders).toEqual([])
  })
})
