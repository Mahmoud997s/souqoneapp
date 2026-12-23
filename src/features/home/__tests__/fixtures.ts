import type { CarBrand } from '../../../api/cars'
import { HOME_BRANDS } from '../../../constants/homeBrands'
import type { HomePlace } from '../hooks/homeFirstPage'
import type { HomeFeedCardItem, HomeFeedListing, HomeFeedModules, HomeFeedPage } from '../api/homeFeedTypes'
import type { HomeBrand } from '../utils/homeBrands'

export const HERE: HomePlace = { ready: true, params: undefined }
export const PLACE_UNKNOWN: HomePlace = { ready: false, params: undefined }

export function listing(id: string, entityType: HomeFeedListing['entityType'] = 'CAR'): HomeFeedListing {
  return { key: `${entityType}:${id}`, entityType, id, card: { id, title: `t${id}` } }
}

export function card(id: string, layout: 'large' | 'small', entityType: HomeFeedCardItem['entityType'] = 'CAR'): HomeFeedCardItem {
  return { ...listing(id, entityType), kind: 'card', layout }
}

export function carBrand(slug: string): CarBrand {
  return { id: `brand-${slug}`, name: slug, nameAr: null, slug, isPopular: true, modelCount: 1 }
}

/** A brand of the home, with its logo. */
export function brand(slug: string): HomeBrand {
  const logo = HOME_BRANDS.find((known) => known.slug === slug)
  if (!logo) throw new Error(`the home has no brand ${slug}`)
  return { brand: carBrand(slug), logo }
}

export function modules(over: Partial<HomeFeedModules> = {}): HomeFeedModules {
  return { nearbyServices: [], quickPicks: [], operators: [], operatorsOnline: 0, ...over }
}

export function page(items: HomeFeedPage['items'], over: Partial<HomeFeedPage> = {}): HomeFeedPage {
  return {
    contractVersion: 2,
    sessionId: 's1',
    generatedAt: '2026-12-13T10:00:00.000Z',
    section: 'all',
    personalized: false,
    location: { source: 'none', governorateId: null, governorateName: null, wilayaId: null, wilayaName: null },
    modules: null,
    items,
    nextCursor: null,
    hasMore: false,
    ...over,
  }
}

export function httpError(status: number, code?: string) {
  return Object.assign(new Error(`HTTP ${status}`), { response: { status, data: code ? { code } : {} } })
}
