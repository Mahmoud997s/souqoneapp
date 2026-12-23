import { formatLocation, mapPartToCard } from '../../utils/mappers'
import { getListingLocationText } from '../../utils/listingLocation'

describe('the place on a card', () => {
  it.each([
    ['a governorate code and a city', { governorate: 'OM_MUS', city: 'مطرح' }, 'مسقط، مطرح'],
    ['an Arabic governorate and a city', { governorate: 'مسقط', city: 'مطرح' }, 'مسقط، مطرح'],
    ['English names', { governorate: 'Muscat', city: 'Muttrah' }, 'مسقط، مطرح'],
    ['a governorate code alone', { governorate: 'OM_DHO' }, 'ظفار'],
    ['a code the app does not know', { governorate: 'OM_XXX' }, ''],
  ])('of %s', (_case, place, words) => {
    expect(getListingLocationText(mapPartToCard({ id: 'p1', ...place }))).toBe(words)
  })
})

describe('formatLocation with governorateRef/wilayaRef', () => {
  it('a wilaya named like its governorate is shown once', () => {
    expect(formatLocation({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'مسقط' } })).toBe('مسقط')
  })

  it('governorate and a different wilaya are joined', () => {
    expect(formatLocation({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'مطرح' } })).toBe('مسقط، مطرح')
  })

  it('a governorateRef with no name shows the wilaya alone, never "undefined"', () => {
    expect(formatLocation({ governorateRef: { id: 'g1' }, wilayaRef: { nameAr: 'مطرح' } })).toBe('مطرح')
  })
})
