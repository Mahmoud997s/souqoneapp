import fs from 'fs'
import path from 'path'
const ROOT = path.resolve(__dirname, '../../..')

function collectSourceFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '_parked' || entry.name === '__tests__' || entry.name === 'navigation') {
        continue
      }
      collectSourceFiles(full, out)
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.(spec|test)\.(ts|tsx)$/.test(entry.name)
    ) {
      out.push(full)
    }
  }
  return out
}

describe('D-346 route caller guards', () => {
  it('forbids literal detail/edit/post/login route pushes outside src/navigation', () => {
    const files = [
      ...collectSourceFiles(path.join(ROOT, 'src')),
      ...collectSourceFiles(path.join(ROOT, 'app')),
    ]
    const forbidden = [
      /router\.(push|replace|navigate)\(\s*['"`]\/login['"`]/,
      /router\.(push|replace|navigate)\(\s*\{\s*pathname:\s*['"`]\/login['"`]/,
      /router\.(push|replace|navigate)\(\s*['"`]\/\(auth\)\/login/,
      /router\.(push|replace|navigate)\(\s*['"`]\/\(modals\)\/post-category['"`]/,
      /router\.(push|replace|navigate)\(\s*['"`]\/post['"`]/,
      /router\.(push|replace|navigate)\(\s*['"`]\/post\/edit\//,
      /router\.(push|replace|navigate)\(\s*`\/listings\//,
      /router\.(push|replace|navigate)\(\s*['"`]\/chat\//,
      /router\.(push|replace|navigate)\(\s*['"`]\/(?:cars|buses|equipment|parts|services)\/edit\//,
    ]
    const authOnlyForbidden = [
      /router\.(push|replace|navigate)\(\s*['"`]\/\(auth\)\/(register|forgot-password|reset-password|verify-email|onboarding)/,
    ]
    const violations: string[] = []
    for (const file of files) {
      const rel = path.relative(ROOT, file).replace(/\\/g, '/')
      // Auth screens, Window-1 forbidden files (delete-account), and redirect screens are excluded
      if (
        rel.startsWith('app/(auth)/') ||
        rel === 'app/profile/delete-account.tsx' ||
        rel === 'app/listings/[id].tsx' ||
        rel === 'app/post/edit/[id].tsx' ||
        rel === 'app/(tabs)/post.tsx'
      ) {
        continue
      }
      const content = fs.readFileSync(file, 'utf8')
      for (const rx of forbidden) {
        if (rx.test(content)) {
          violations.push(`${rel} matched ${rx}`)
        }
      }
      if (rel !== 'app/index.tsx') {
        for (const rx of authOnlyForbidden) {
          if (rx.test(content)) {
            violations.push(`${rel} matched ${rx}`)
          }
        }
      }
    }
    expect(violations).toEqual([])
  })
})
