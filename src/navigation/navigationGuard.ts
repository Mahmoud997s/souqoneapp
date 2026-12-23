import { router as expoRouter, type Href } from 'expo-router'

type ExpoRouter = typeof expoRouter

export const NAVIGATION_GUARD_WINDOW_MS = 600

let lastNormalizedHref: string | null = null
let lastNavigationAt = -Infinity

const patchedRouters = new WeakSet<object>()

/**
 * Produces a canonical string key for any expo-router Href (string or object form)
 * so rapid duplicate taps on `{ pathname, params }` and strings match reliably.
 */
export function normalizeNavigationHref(href: Href): string {
  if (typeof href === 'string') {
    return href
  }
  const pathname = href.pathname ?? ''
  const rawParams = href.params
  if (!rawParams || typeof rawParams !== 'object') {
    return pathname
  }
  const sortedKeys = Object.keys(rawParams).sort()
  if (sortedKeys.length === 0) {
    return pathname
  }
  const serializedParams = sortedKeys
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(rawParams[key]))}`)
    .join('&')
  return `${pathname}?${serializedParams}`
}

/**
 * Returns true if navigating to `href` at `now` should proceed, or false if the
 * exact same normalized href was navigated to within `NAVIGATION_GUARD_WINDOW_MS`.
 */
export function shouldAllowNavigation(href: Href, now: number = Date.now()): boolean {
  const normalized = normalizeNavigationHref(href)
  if (
    lastNormalizedHref === normalized &&
    now - lastNavigationAt >= 0 &&
    now - lastNavigationAt < NAVIGATION_GUARD_WINDOW_MS
  ) {
    return false
  }
  lastNormalizedHref = normalized
  lastNavigationAt = now
  return true
}

/** @internal */
export function resetNavigationGuard(): void {
  lastNormalizedHref = null
  lastNavigationAt = -Infinity
}

type GuardableRouter = Partial<Pick<ExpoRouter, 'push' | 'navigate'>>

/**
 * Patches the singleton expo-router `push` and `navigate` methods once so
 * both `router.*` and `useRouter().*` callers share one double-tap guard.
 * `replace`, `back`, and `dismiss*` are never blocked.
 */
export function installNavigationGuard(
  targetRouter: GuardableRouter | undefined = expoRouter
): void {
  if (!targetRouter || patchedRouters.has(targetRouter)) {
    return
  }
  patchedRouters.add(targetRouter)

  if (typeof targetRouter.push === 'function') {
    const originalPush = targetRouter.push.bind(targetRouter)
    targetRouter.push = ((href: Href, options?: Parameters<ExpoRouter['push']>[1]) => {
      if (!shouldAllowNavigation(href)) {
        return
      }
      return originalPush(href, options)
    }) as ExpoRouter['push']
  }

  if (typeof targetRouter.navigate === 'function') {
    const originalNavigate = targetRouter.navigate.bind(targetRouter)
    targetRouter.navigate = ((href: Href, options?: Parameters<ExpoRouter['navigate']>[1]) => {
      if (!shouldAllowNavigation(href)) {
        return
      }
      return originalNavigate(href, options)
    }) as ExpoRouter['navigate']
  }
}
