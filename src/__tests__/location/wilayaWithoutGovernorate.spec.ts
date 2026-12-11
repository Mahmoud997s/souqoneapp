/**
 * A row can carry the wilaya relation without the governorate relation (an older row, or a
 * payload that selected only one of them). The card and detail location then fell back to the
 * legacy text fields and showed nothing. It must show the wilaya name instead.
 */
import { formatLocation, mapListingToCard, mapPartToCard } from '../../utils/mappers'

const bawshar = { id: 101, nameAr: 'بوشر', nameEn: 'Bawshar' }

describe('location with a wilaya but no governorate', () => {
  it('shows the wilaya name', () => {
    expect(formatLocation({ wilayaRef: bawshar })).toBe('بوشر')
    expect(formatLocation({ governorateRef: null, wilayaRef: bawshar })).toBe('بوشر')
  })

  it('reaches the cards through the mappers', () => {
    expect(mapListingToCard({ id: 'c1', wilayaRef: bawshar }).governorate).toBe('بوشر')
    expect(mapPartToCard({ id: 'p1', wilayaRef: bawshar }).governorate).toBe('بوشر')
  })

  it('keeps the legacy text when the row has it', () => {
    expect(formatLocation({ wilayaRef: bawshar, governorate: 'MUSCAT' })).toBe(formatLocation({ governorate: 'MUSCAT' }))
  })

  it('leaves the other cases as they were', () => {
    expect(formatLocation({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: bawshar })).toBe('مسقط، بوشر')
    expect(formatLocation({ governorateRef: { nameAr: 'مسقط' } })).toBe('مسقط')
    expect(formatLocation({})).toBe('')
  })
})
