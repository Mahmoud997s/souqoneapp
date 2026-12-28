import { FEATURES } from '../constants/features'
import { HOME_CATEGORIES } from '../constants/homeCategories'
import { routeForNotification } from '../utils/notificationRouter'
import { SEARCH_ORDER } from '../features/search/model/sections'
import { MY_LISTINGS_SECTIONS_CONFIG } from '../constants/myListingsSections'
import { FAVORITES_CATEGORY_FILTERS } from '../../app/profile/favorites'

describe('PR-A: Hide Jobs & Transport Entry Points', () => {
  it('features constants disable jobs and transport', () => {
    expect(FEATURES.JOBS_ENABLED).toBe(false)
    expect(FEATURES.TRANSPORT_ENABLED).toBe(false)
  })

  it('HOME_CATEGORIES contains only active items and omits jobs and transport', () => {
    const ids = HOME_CATEGORIES.map(c => c.id)
    expect(ids).not.toContain('jobs')
    expect(ids).not.toContain('transport')
    expect(ids).toEqual(['cars', 'services', 'parts', 'equipment', 'buses', 'operators'])
  })

  it('routeForNotification routes jobs and transport to null (safe fallback)', () => {
    expect(routeForNotification({ jobId: '123' } as any)).toBeNull()
    expect(routeForNotification({ applicationId: '456' } as any)).toBeNull()
    expect(routeForNotification({ requestId: '789' } as any)).toBeNull()
    expect(routeForNotification({ bookingId: '101' } as any)).toBeNull()
    expect(routeForNotification({ entityType: 'JOB', entityId: '123' } as any)).toBeNull()
    expect(routeForNotification({ entityType: 'TRANSPORT_REQUEST', entityId: '789' } as any)).toBeNull()
  })

  it('the search offers no jobs or transport section', () => {
    expect(SEARCH_ORDER).toEqual(['all', 'cars', 'parts', 'buses', 'equipment', 'services', 'operators'])
  })

  it('MY_LISTINGS_SECTIONS_CONFIG has no job or transport section', () => {
    const entityTypes = MY_LISTINGS_SECTIONS_CONFIG.map(s => s.entityType)
    expect(entityTypes).not.toContain('job')
    expect(entityTypes).not.toContain('transport')
  })

  it('FAVORITES_CATEGORY_FILTERS has no jobs or transport filter', () => {
    const filterIds = FAVORITES_CATEGORY_FILTERS.map(f => f.id)
    expect(filterIds).not.toContain('jobs')
    expect(filterIds).not.toContain('transport')
    expect(filterIds).toEqual(['all', 'cars', 'services', 'parts', 'buses', 'equipment'])
  })

})
