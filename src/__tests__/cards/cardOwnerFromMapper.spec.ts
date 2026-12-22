import { isOwnListing } from '../../utils/isOwnListing'
import { favoriteTypeForCard } from '../../features/favorites/favoriteEntityTypes'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'
import { UnifiedCardItem } from '../../types/unified-card.types'

type Row = Record<string, unknown>

const MAPPERS = {
  listing: mapListingToCard,
  service: mapServiceToCard,
  part: mapPartToCard,
  bus: mapBusToCard,
  equipment: mapEquipmentToCard,
  operator: mapOperatorToCard,
}

const VIEWER = 'u1'

/** Every place a server row can name its owner, plus the backend's own `isOwn` answer. */
const OWNER_SHAPES: Row[] = [
  {},
  { userId: VIEWER },
  { sellerId: VIEWER },
  { ownerId: VIEWER },
  { authorId: VIEWER },
  { user: { id: VIEWER } },
  { seller: { id: VIEWER } },
  { user: { id: 'u2' } },
  { userId: 'u2', seller: { id: VIEWER } },
  { userId: VIEWER, user: { id: 'u2' } },
  { userId: '  ' },
  { isOwn: true },
  { isOwn: false, userId: VIEWER },
  { isOwn: true, user: { id: 'u2' } },
]

const LISTING_TYPES: Row[] = [{}, { dealType: 'SALE' }, { dealType: 'RENTAL' }, { type: 'sale' }]

function rows(): Array<Row & { id: string }> {
  return OWNER_SHAPES.flatMap((owner) => LISTING_TYPES.map((type) => ({ id: 'x', title: 't', ...type, ...owner })))
}

function withoutRaw(item: UnifiedCardItem): UnifiedCardItem {
  const copy: Row = { ...item }
  delete copy.raw
  return copy as unknown as UnifiedCardItem
}

describe('the owner check on a card needs only the mapped item', () => {
  it.each(Object.keys(MAPPERS) as (keyof typeof MAPPERS)[])('%s: same answer without the server row', (section) => {
    const mismatches: string[] = []
    for (const row of rows()) {
      const mapped = MAPPERS[section](row)
      const before = isOwnListing(mapped, VIEWER)
      const after = isOwnListing(withoutRaw(mapped), VIEWER)
      if (before !== after) mismatches.push(`${JSON.stringify(row)} -> ${before} vs ${after}`)
    }
    expect(mismatches).toEqual([])
  })

  it.each(Object.keys(MAPPERS) as (keyof typeof MAPPERS)[])('%s: favorite type is the same without the server row', (section) => {
    const mismatches: string[] = []
    for (const row of rows()) {
      const mapped = MAPPERS[section](row)
      const before = favoriteTypeForCard(mapped)
      const after = favoriteTypeForCard(withoutRaw(mapped))
      if (before !== after) mismatches.push(`${JSON.stringify(row)} -> ${before} vs ${after}`)
    }
    expect(mismatches).toEqual([])
  })
})

describe('the mappers copy the owner', () => {
  it.each(Object.keys(MAPPERS) as (keyof typeof MAPPERS)[])('%s keeps the owner id and the backend answer', (section) => {
    const map = MAPPERS[section]
    expect(map({ id: 'x', userId: 'u7' }).ownerId).toBe('u7')
    expect(map({ id: 'x', authorId: 'u8' }).ownerId).toBe('u8')
    expect(map({ id: 'x', seller: { id: 'u9' } }).ownerId).toBe('u9')
    expect(map({ id: 'x' }).ownerId).toBeUndefined()
    expect(map({ id: 'x', isOwn: true }).isOwn).toBe(true)
    expect(map({ id: 'x', isOwn: false }).isOwn).toBe(false)
    expect(map({ id: 'x', isOwn: 'yes' }).isOwn).toBeUndefined()
  })
})
