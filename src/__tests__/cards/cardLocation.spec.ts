import { formatLocation } from '../../utils/mappers'
import { getCardLocation } from '../../utils/listingLocation'
import type { CardItemLike } from '../../utils/cardItemHelpers'

type Located = { governorate?: string | null; raw?: Record<string, unknown> }

/** The inline expressions the cards used before stage 3.6, copied as they were. */
const legacy = {
  equipment: (item: Located) => item.governorate || '',
  part: (item: Located, rawData: Record<string, unknown>) =>
    item.governorate ? item.governorate : formatLocation(rawData) || undefined,
  service: (item: Located) => item.governorate || undefined,
}

const refsRaw = {
  governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' },
  wilayaRef: { id: 11, nameAr: 'السيب', nameEn: 'Seeb' },
}
const govOnlyRefRaw = { governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' } }
const legacyCodeRaw = { governorate: 'OM_MUS', city: 'مطرح' }
const legacyCodeOnlyRaw = { governorate: 'OM_DHO' }
const unknownCodeRaw = { governorate: 'OM_XXX' }
const emptyRaw = {}

const governorates: Array<string | null | undefined> = ['مسقط، مطرح', 'OM_MUS', '', null, undefined]
const raws: Array<Record<string, unknown>> = [
  refsRaw,
  govOnlyRefRaw,
  legacyCodeRaw,
  legacyCodeOnlyRaw,
  unknownCodeRaw,
  emptyRaw,
]

const cases = governorates.flatMap((governorate) =>
  raws.map((raw) => ({ item: { governorate, raw } as Located, raw }))
)

describe('getCardLocation keeps each card output unchanged (stage 3.6)', () => {
  it.each(cases)('equipment: governorate=$item.governorate, raw=$raw', ({ item }) => {
    expect(getCardLocation('equipment', item as CardItemLike)).toBe(legacy.equipment(item))
  })

  it.each(cases)('part with raw payload: governorate=$item.governorate, raw=$raw', ({ item, raw }) => {
    expect(getCardLocation('part', item as CardItemLike, raw)).toBe(legacy.part(item, raw))
  })

  it.each(cases)('service: governorate=$item.governorate, raw=$raw', ({ item }) => {
    expect(getCardLocation('service', item as CardItemLike)).toBe(legacy.service(item))
  })

  it('part without a raw payload formats the item itself, as PartCard did with `item.raw || item`', () => {
    const item: Located = { ...refsRaw, governorate: '' }
    expect(getCardLocation('part', item as CardItemLike)).toBe(legacy.part(item, item as Record<string, unknown>))
    expect(getCardLocation('part', item as CardItemLike)).toBe('مسقط، السيب')
  })
})

describe('getCardLocation pins today’s visible values', () => {
  it('uses the mapped governorate first for every vertical', () => {
    for (const vertical of ['equipment', 'part', 'service'] as const) {
      expect(getCardLocation(vertical, { governorate: 'مسقط، مطرح', raw: refsRaw }, refsRaw)).toBe('مسقط، مطرح')
    }
  })

  it('equipment without a governorate hides the location row with an empty string', () => {
    expect(getCardLocation('equipment', { governorate: '' })).toBe('')
    expect(getCardLocation('equipment', {})).toBe('')
  })

  it('service without a governorate leaves the location to ListingCardBase', () => {
    expect(getCardLocation('service', { governorate: null })).toBeUndefined()
  })

  it('part without a governorate formats the raw refs, then falls back to ListingCardBase', () => {
    expect(getCardLocation('part', { governorate: '' }, refsRaw)).toBe('مسقط، السيب')
    expect(getCardLocation('part', { governorate: '' }, emptyRaw)).toBeUndefined()
  })
})

/** What ListingCardBase shows for a location prop (ListingCardBase.tsx: string check, trim, placeholder text). */
function shownByBase(location: unknown): string {
  const trimmed = typeof location === 'string' ? location.trim() : ''
  return trimmed.length > 0 && trimmed !== 'موقع غير محدد' ? trimmed : ''
}

describe('getCardLocation with a governorate that is not a string (stage 3.7)', () => {
  const odd: unknown[] = [5, true, { nameAr: 'مسقط' }, ['مسقط']]

  it.each(odd)('equipment, part and service still show no location: governorate=%p', (governorate) => {
    const item = { governorate, raw: refsRaw } as unknown as Located
    expect(shownByBase(getCardLocation('equipment', item as CardItemLike))).toBe(shownByBase(legacy.equipment(item)))
    expect(shownByBase(getCardLocation('part', item as CardItemLike, refsRaw))).toBe(shownByBase(legacy.part(item, refsRaw)))
    expect(shownByBase(getCardLocation('service', item as CardItemLike))).toBe(shownByBase(legacy.service(item)))
    expect(getCardLocation('service', item as CardItemLike)).toBe('')
  })
})
