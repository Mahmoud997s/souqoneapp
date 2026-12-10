import {
  mapListingToCard,
  mapBusToCard,
  mapEquipmentToCard,
  mapPartToCard,
  mapServiceToCard,
  mapOperatorToCard,
} from '../utils/mappers'
import { getCardSellerVerified } from '../utils/cardItemHelpers'
import type { UnifiedCardItem } from '../types/unified-card.types'

type Mapper = (item: never) => UnifiedCardItem
const run = (fn: Mapper, input: unknown): UnifiedCardItem => fn(input as never)

const owner = (over: Record<string, unknown> = {}) => ({
  id: 'u-1',
  username: 'ahmed',
  displayName: 'أحمد البلوشي',
  avatarUrl: 'https://img.test/avatar.jpg',
  isVerified: true,
  ...over,
})

// Every vertical, with the key the server really uses for the owner.
const VERTICALS: [string, Mapper, 'seller' | 'user', string][] = [
  ['cars', mapListingToCard, 'seller', 'LISTING'],
  ['parts', mapPartToCard, 'seller', 'SPARE_PART'],
  ['buses', mapBusToCard, 'user', 'BUS_LISTING'],
  ['equipment', mapEquipmentToCard, 'user', 'EQUIPMENT_LISTING'],
  ['services', mapServiceToCard, 'user', 'CAR_SERVICE'],
  ['operators', mapOperatorToCard, 'user', 'OPERATOR_LISTING'],
]

describe('card seller fields come from one place', () => {
  describe.each(VERTICALS)('%s', (_name, fn, key, entityType) => {
    it('flattens the owner found under the vertical key', () => {
      const out = run(fn, { id: 'x', images: [], [key]: owner() })
      expect(out.sellerId).toBe('u-1')
      expect(out.sellerName).toBe('أحمد البلوشي')
      expect(out.sellerAvatarUrl).toBe('https://img.test/avatar.jpg')
      expect(out.isVerified).toBe(true)
    })

    it('reads the owner from the other key too (seller or user)', () => {
      const other = key === 'seller' ? 'user' : 'seller'
      const out = run(fn, { id: 'x', images: [], [other]: owner({ isVerified: false }) })
      expect(out.sellerId).toBe('u-1')
      expect(out.isVerified).toBe(false)
    })

    it('exposes the chat entity type of its vertical', () => {
      expect(run(fn, { id: 'x', images: [] }).contactEntityType).toBe(entityType)
    })

    it('leaves identity undefined and verified false when no owner is loaded', () => {
      const out = run(fn, { id: 'x', images: [] })
      expect(out.sellerId).toBeUndefined()
      expect(out.sellerName).toBeUndefined()
      expect(out.sellerAvatarUrl).toBeUndefined()
      expect(out.isVerified).toBe(false)
    })

    it('falls back to username, and drops empty strings', () => {
      const out = run(fn, {
        id: 'x',
        images: [],
        [key]: owner({ displayName: '', avatarUrl: '' }),
      })
      expect(out.sellerName).toBe('ahmed')
      expect(out.sellerAvatarUrl).toBeUndefined()
    })

    it('keeps the listing-level isVerified when no owner object is present', () => {
      expect(run(fn, { id: 'x', images: [], isVerified: true }).isVerified).toBe(true)
    })

    it('agrees with what the card reads (getCardSellerVerified)', () => {
      for (const verified of [true, false]) {
        const out = run(fn, { id: 'x', images: [], [key]: owner({ isVerified: verified }) })
        expect(getCardSellerVerified(out)).toBe(verified)
      }
    })
  })

  it('keeps the flat fields at the top level so the card memo comparator sees them', () => {
    const out = run(mapListingToCard, { id: 'x', images: [], seller: owner() })
    expect('seller' in out).toBe(false)
    expect('user' in out).toBe(false)
  })
})
