import type { HomeFeedCardItem, HomeFeedPage, HomeFeedStripItem } from '../api/homeFeedTypes'

export function card(id: string, layout: 'large' | 'small', entityType: HomeFeedCardItem['entityType'] = 'CAR'): HomeFeedCardItem {
  return { key: `${entityType}:${id}`, kind: 'card', layout, entityType, id, card: { id, title: `t${id}` } }
}

export function strip(key: string, ids: string[]): HomeFeedStripItem {
  return {
    key,
    kind: 'strip',
    strip: {
      type: 'nearby_services',
      title: 'خدمات قريبة منك',
      items: ids.map((id) => ({ entityType: 'SERVICE', id, card: { id } })),
    },
  }
}

export function page(items: HomeFeedPage['items'], over: Partial<HomeFeedPage> = {}): HomeFeedPage {
  return {
    contractVersion: 1,
    sessionId: 's1',
    generatedAt: '2026-12-13T10:00:00.000Z',
    section: 'all',
    personalized: false,
    location: { source: 'none', governorateId: null, governorateName: null, wilayaId: null, wilayaName: null },
    items,
    nextCursor: null,
    hasMore: false,
    ...over,
  }
}

export function httpError(status: number, code?: string) {
  return Object.assign(new Error(`HTTP ${status}`), { response: { status, data: code ? { code } : {} } })
}
