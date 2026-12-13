import { HOME_FEED_SECTIONS } from '../api/homeFeedTypes'
import { SMART_HOME_CATEGORIES, activeCategoryId, resolveCategoryTap } from '../utils/homeCategories'

const byId = (id: string) => SMART_HOME_CATEGORIES.find((c) => c.id === id)!

describe('smart home categories (prototype order)', () => {
  it('has the seven prototype entries in order, each with a real section or route', () => {
    expect(SMART_HOME_CATEGORIES.map((c) => c.label)).toEqual([
      'سيارات',
      'خدمات',
      'قطع غيار',
      'معدات',
      'حافلات',
      'المشغلين',
      'تصفح الكل',
    ])
    for (const c of SMART_HOME_CATEGORIES) {
      if (c.section) expect(HOME_FEED_SECTIONS).toContain(c.section)
      else expect(c.route).toBeTruthy()
    }
    expect(SMART_HOME_CATEGORIES.filter((c) => c.isAction).map((c) => c.id)).toEqual(['browse'])
  })

  it('opens a section, and the same one again goes back to all', () => {
    expect(resolveCategoryTap(byId('cars'), 'all')).toEqual({ kind: 'section', section: 'cars' })
    expect(resolveCategoryTap(byId('cars'), 'cars')).toEqual({ kind: 'section', section: 'all' })
    expect(resolveCategoryTap(byId('parts'), 'cars')).toEqual({ kind: 'section', section: 'parts' })
  })

  it('sends operators to their page and browse all to search', () => {
    expect(resolveCategoryTap(byId('operators'), 'all')).toEqual({ kind: 'route', route: '/equipment/operators/browse' })
    expect(resolveCategoryTap(byId('browse'), 'cars')).toEqual({ kind: 'route', route: '/(tabs)/search' })
  })

  it('marks the open section, and nothing for all', () => {
    expect(activeCategoryId('all')).toBeNull()
    expect(activeCategoryId('buses')).toBe('buses')
    expect(activeCategoryId('operators')).toBeNull() // operators open their own page
  })
})
