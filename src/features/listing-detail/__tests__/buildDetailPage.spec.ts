import { mapCarDetail } from '../../../utils/listing-detail/mapCarDetail'
import type { CarDetailApi } from '../../../types/carDetailApi.types'
import { buildDetailPage } from '../model/buildDetailPage'
import type { DetailBlock, DetailPageModel } from '../model/detailPage.types'
import { detailFailureOf, isStale } from '../model/detailStatus'
import { carContent } from '../model/sections/carContent'
import { carRow, SELLER_ID } from './carFixture'

const NOW = new Date('2026-12-24T12:00:00.000Z')

function pageOf(overrides: Partial<CarDetailApi> = {}, viewerId?: string): DetailPageModel | null {
  const raw = carRow({ createdAt: '2026-12-01T00:00:00.000Z', ...overrides })
  return buildDetailPage(carContent(mapCarDetail(raw), raw), viewerId, NOW)
}

const kindsOf = (page: DetailPageModel | null) => page?.blocks.map((block) => block.kind)

function blockOf<K extends DetailBlock['kind']>(page: DetailPageModel | null, kind: K) {
  return page?.blocks.find((block): block is Extract<DetailBlock, { kind: K }> => block.kind === kind)
}

describe('buildDetailPage', () => {
  it('orders the cards of an active ad for a visitor and puts the contact bar under them', () => {
    const page = pageOf()
    expect(kindsOf(page)).toEqual([
      'summary', 'facts', 'description', 'specs', 'rental', 'features', 'location', 'seller', 'rating', 'similar', 'safety',
    ])
    expect(page?.bar).toBe('contact')
    expect(blockOf(page, 'seller')?.canReveal).toBe(true)
    expect(blockOf(page, 'safety')?.reportModel).toBe('listing')
  })

  it('gives the owner their strip and buttons, and no seller card, report or rating of themselves', () => {
    const page = pageOf({}, SELLER_ID)
    expect(kindsOf(page)).toEqual([
      'ownerStrip', 'summary', 'facts', 'description', 'specs', 'rental', 'features', 'location', 'rating', 'similar', 'safety',
    ])
    expect(page?.bar).toBe('owner')
    expect(page?.isOwner).toBe(true)
    expect(blockOf(page, 'rating')?.canRate).toBe(false)
    expect(blockOf(page, 'safety')?.reportModel).toBeNull()
  })

  it.each([
    ['SOLD', 'تم بيع هذا الإعلان'],
    ['RENTED', 'تم تأجير هذا الإعلان'],
  ] as const)('says that a %s ad is closed and offers no number or contact', (status, text) => {
    const page = pageOf({ status })
    expect(blockOf(page, 'notice')?.notice).toEqual({ tone: 'closed', text })
    expect(page?.bar).toBe('closed')
    expect(blockOf(page, 'seller')?.canReveal).toBe(false)
  })

  it.each(['DRAFT', 'ARCHIVED', 'SUSPENDED'] as const)('has no page of a %s ad for anyone but its owner', (status) => {
    expect(pageOf({ status })).toBeNull()
    const own = pageOf({ status }, SELLER_ID)
    expect(blockOf(own, 'notice')?.notice.tone).toBe('warning')
    expect(own?.bar).toBe('owner')
  })

  it('shows an ad hidden by the admins to its owner only, with the reason', () => {
    const hidden = { hiddenByModeration: true, moderationReason: 'صور مخالفة' } as Partial<CarDetailApi>
    expect(pageOf(hidden)).toBeNull()
    expect(blockOf(pageOf(hidden, SELLER_ID), 'hidden')?.reason).toBe('صور مخالفة')
  })

  it('warns that an ad posted more than six months ago may be gone', () => {
    const createdAt = '2026-06-01T00:00:00.000Z'
    expect(blockOf(pageOf({ createdAt }), 'notice')?.notice.text).toContain('تأكد من توفره')
    expect(blockOf(pageOf({ createdAt }, SELLER_ID), 'notice')?.notice.text).toContain('راجع بياناته')
    expect(isStale('2026-07-01T00:00:00.000Z', NOW)).toBe(false)
    expect(isStale(null, NOW)).toBe(false)
  })

  it('builds no card for what the ad does not say', () => {
    const page = pageOf({
      description: '   ',
      features: [],
      latitude: null,
      longitude: null,
      governorate: undefined,
      city: undefined,
      dealType: 'SALE',
      dailyPrice: null,
      monthlyPrice: null,
    } as Partial<CarDetailApi>)
    const kinds = kindsOf(page)
    expect(kinds).not.toContain('description')
    expect(kinds).not.toContain('features')
    expect(kinds).not.toContain('location')
    expect(kinds).not.toContain('rental')
  })

  it('names a request to buy as one', () => {
    const page = pageOf({ dealType: 'WANTED' } as Partial<CarDetailApi>)
    expect(page?.isRequest).toBe(true)
    expect(blockOf(page, 'summary')?.summary.price.caption).toBe('الميزانية المتوقعة')
  })
})

describe('detailFailureOf', () => {
  it.each([
    ['notFound', 'notFound'],
    ['offline', 'offline'],
    ['timeout', 'timeout'],
    ['serverError', 'serverError'],
    ['forbidden', 'error'],
    ['unknown', 'error'],
  ] as const)('%s stands as %s', (kind, failure) => {
    expect(detailFailureOf(kind)).toBe(failure)
  })
})
