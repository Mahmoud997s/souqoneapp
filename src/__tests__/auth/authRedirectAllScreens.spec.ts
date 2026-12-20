import fs from 'fs'
import path from 'path'
import {
  buildRegisterRoute,
  buildVerifyEmailRoute,
  resolvePostAuthTarget,
  toExpoHref,
} from '../../components/auth/authRedirect'
import { loginRoute } from '../../navigation/listingRoutes'

const APP_DIR = path.resolve(__dirname, '../../../app')

function collectAppScreens(dir: string): string[] {
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '(auth)' || entry.name === '__tests__' || entry.name === '_parked') continue
      results.push(...collectAppScreens(full))
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) continue
    if (entry.name.startsWith('_layout') || entry.name.startsWith('+')) continue
    const rel = path.relative(APP_DIR, full).replace(/\\/g, '/').replace(/\.(ts|tsx)$/, '')
    const withoutIndex = rel === 'index' ? '' : rel.replace(/\/index$/, '')
    const concrete = withoutIndex
      .replace(/\[id\]/g, 'item-1')
      .replace(/\[entityId\]/g, 'r1')
      .replace(/\[userId\]/g, 'u1')
      .replace(/\[type\]/g, 'car')
      .replace(/\[slug\]/g, 'slug-1')
      .replace(/\[\.\.\.[^\]]+\]/g, 'rest')
    const route = concrete ? `/${concrete}` : '/'
    results.push(route)
  }
  return Array.from(new Set(results)).sort()
}

const ALL_APP_SCREENS = collectAppScreens(APP_DIR)

const SAMPLE_WITH_QUERY = [
  ...ALL_APP_SCREENS,
  '/profile/favorites',
  '/cars/drafts',
  '/buses/edit/b1',
  '/reviews/r1?type=CAR&write=true',
  '/(modals)/post-category',
]

const UNIQUE_PATHS = Array.from(new Set(SAMPLE_WITH_QUERY))

function extractRedirectFromLoginRoute(route: string): string {
  const idx = route.indexOf('redirect=')
  if (idx < 0) return ''
  return decodeURIComponent(route.slice(idx + 'redirect='.length))
}

describe('Auth redirect round-trip across every screen under app/', () => {
  it('discovers screens dynamically from app/', () => {
    expect(ALL_APP_SCREENS.length).toBeGreaterThan(20)
    expect(ALL_APP_SCREENS).toContain('/profile/favorites')
    expect(ALL_APP_SCREENS).toContain('/cars/drafts')
    expect(ALL_APP_SCREENS).toContain('/(modals)/post-category')
  })

  it.each(UNIQUE_PATHS)(
    'loginRoute(%s) -> resolvePostAuthTarget -> toExpoHref preserves the exact path',
    (targetPath) => {
      const loginHref = loginRoute(targetPath)
      expect(typeof loginHref).toBe('string')
      const redirectParam = extractRedirectFromLoginRoute(String(loginHref))
      expect(redirectParam).toBe(targetPath)
      const resolved = resolvePostAuthTarget(redirectParam)
      expect(toExpoHref(resolved)).toBe(targetPath)
    }
  )

  it.each(UNIQUE_PATHS)(
    'buildVerifyEmailRoute and buildRegisterRoute preserve redirect=%s through toExpoHref',
    (targetPath) => {
      const verifyHref = toExpoHref(buildVerifyEmailRoute('user@example.com', targetPath))
      expect(typeof verifyHref).toBe('string')
      expect(decodeURIComponent(String(verifyHref))).toContain(`redirect=${targetPath}`)

      const registerHref = toExpoHref(buildRegisterRoute(targetPath))
      expect(typeof registerHref).toBe('string')
      expect(decodeURIComponent(String(registerHref))).toContain(`redirect=${targetPath}`)
    }
  )
})
