import {
  SEARCH_TYPES,
  SEARCH_ENTITY_TYPES,
  parseSearchTabParam,
  entityTypeForTab,
} from '../../utils/search/searchTypes'

describe('Search type registry (D-451 §2)', () => {
  it('holds exactly the six searchable verticals and no jobs', () => {
    expect(SEARCH_ENTITY_TYPES).toEqual(['listings', 'parts', 'buses', 'equipment', 'services', 'operators'])
    expect(SEARCH_ENTITY_TYPES).not.toContain('jobs')
  })

  it('ignores a deep-link `?category=jobs` (falls back to «الكل»)', () => {
    expect(parseSearchTabParam('jobs')).toBe('all')
    expect(parseSearchTabParam(['transport'])).toBe('all')
    expect(parseSearchTabParam(undefined)).toBe('all')
    expect(parseSearchTabParam('cars')).toBe('cars')
    expect(parseSearchTabParam('listings')).toBe('cars')
    expect(parseSearchTabParam('operators')).toBe('operators')
    expect(entityTypeForTab('cars')).toBe('listings')
    expect(entityTypeForTab('all')).toBeUndefined()
  })

  it('labels heavy equipment «معدات ثقيلة»', () => {
    expect(SEARCH_TYPES.equipment.label).toBe('معدات ثقيلة')
  })
})
