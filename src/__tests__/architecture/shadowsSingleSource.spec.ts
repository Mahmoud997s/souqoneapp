/**
 * Guard: every view shadow goes through src/constants/shadows.ts. On iOS a layer shadow
 * (shadowColor / shadowOpacity / shadowRadius / shadowOffset) on a view without a solid background
 * is rendered from the view's pixels in an extra offscreen pass on every draw (React Native 0.88
 * logs it as "(ADVICE) ... cannot calculate shadow efficiently"); the shared module gives iOS a
 * box shadow instead. Text shadows (textShadow*) are not view shadows and stay where they are.
 */
import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')
const SHADOWS_MODULE = 'src/constants/shadows.ts'
const LAYER_SHADOW_PROP = /(?<![A-Za-z])shadow(Color|Opacity|Radius|Offset)\s*:/

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (!['__tests__', '_parked', 'node_modules'].includes(e.name)) sourceFiles(p, out)
    } else if (/\.(ts|tsx)$/.test(e.name) && !/\.(spec|test)\./.test(e.name)) {
      out.push(p)
    }
  }
  return out
}

describe('view shadows come from the shared shadow module', () => {
  const files = [...sourceFiles(path.join(ROOT, 'app')), ...sourceFiles(path.join(ROOT, 'src'))]

  it('finds the files it checks, the shared module among them', () => {
    expect(files.length).toBeGreaterThan(300)
    expect(files.some((f) => path.relative(ROOT, f).replace(/\\/g, '/') === SHADOWS_MODULE)).toBe(true)
  })

  it('no file outside src/constants/shadows.ts sets a layer shadow prop', () => {
    const offenders: string[] = []
    for (const file of files) {
      const rel = path.relative(ROOT, file).replace(/\\/g, '/')
      if (rel === SHADOWS_MODULE) continue
      fs.readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (LAYER_SHADOW_PROP.test(line)) offenders.push(`${rel}:${i + 1}`)
        })
    }
    expect(offenders).toEqual([])
  })
})
