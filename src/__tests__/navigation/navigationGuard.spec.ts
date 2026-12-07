import {
  NAVIGATION_GUARD_WINDOW_MS,
  installNavigationGuard,
  normalizeNavigationHref,
  resetNavigationGuard,
  shouldAllowNavigation,
} from '../../navigation/navigationGuard'

describe('navigationGuard (D-493 Part B)', () => {
  beforeEach(() => {
    resetNavigationGuard()
  })

  it('blocks duplicate same-href navigation within the guard window and allows after it', () => {
    expect(shouldAllowNavigation('/cars/101', 1000)).toBe(true)
    expect(shouldAllowNavigation('/cars/101', 1000 + NAVIGATION_GUARD_WINDOW_MS - 1)).toBe(false)
    expect(shouldAllowNavigation('/cars/101', 1000 + NAVIGATION_GUARD_WINDOW_MS)).toBe(true)
  })

  it('never blocks navigation to a different href', () => {
    expect(shouldAllowNavigation('/cars/101', 2000)).toBe(true)
    expect(shouldAllowNavigation('/cars/202', 2010)).toBe(true)
    expect(shouldAllowNavigation('/cars/101', 2020)).toBe(true)
  })

  it('normalizes object-form hrefs deterministically regardless of param key order', () => {
    const a = { pathname: '/admin/reports/[id]' as const, params: { id: 'rep-1', tab: 'open' } }
    const b = { pathname: '/admin/reports/[id]' as const, params: { tab: 'open', id: 'rep-1' } }
    expect(normalizeNavigationHref(a)).toBe('/admin/reports/[id]?id=rep-1&tab=open')
    expect(normalizeNavigationHref(b)).toBe('/admin/reports/[id]?id=rep-1&tab=open')

    expect(shouldAllowNavigation(a, 5000)).toBe(true)
    expect(shouldAllowNavigation(b, 5100)).toBe(false)
  })

  it('wraps router.push and router.navigate once without touching replace or back', () => {
    const basePush = jest.fn()
    const baseNavigate = jest.fn()
    const baseReplace = jest.fn()
    const baseBack = jest.fn()
    const mockRouter = {
      push: basePush,
      navigate: baseNavigate,
      replace: baseReplace,
      back: baseBack,
    }

    installNavigationGuard(mockRouter)
    installNavigationGuard(mockRouter)

    mockRouter.push('/cars/55')
    mockRouter.push('/cars/55')
    expect(basePush).toHaveBeenCalledTimes(1)

    mockRouter.navigate({ pathname: '/admin/reports/[id]', params: { id: 'r1' } })
    mockRouter.navigate({ pathname: '/admin/reports/[id]', params: { id: 'r1' } })
    expect(baseNavigate).toHaveBeenCalledTimes(1)

    mockRouter.push('/cars/99')
    expect(basePush).toHaveBeenCalledTimes(2)

    mockRouter.replace('/cars/99')
    mockRouter.replace('/cars/99')
    expect(baseReplace).toHaveBeenCalledTimes(2)

    mockRouter.back()
    mockRouter.back()
    expect(baseBack).toHaveBeenCalledTimes(2)
  })
})
