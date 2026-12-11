/**
 * A listing can carry the wilaya relation without the governorate relation. Since #339 the
 * card and the detail page show the wilaya name for such a row. The chat banner read only the
 * governorate fields and showed no place at all. It must show the wilaya name too.
 */
import { mapEntityToBannerListing } from '../../utils/chatEntityCard'

const bawshar = { id: 101, nameAr: 'بوشر', nameEn: 'Bawshar' }
const ENTITY_TYPES = ['LISTING', 'BUS_LISTING', 'EQUIPMENT_LISTING', 'SPARE_PART', 'CAR_SERVICE', 'OPERATOR_LISTING']

describe('chat banner place for a wilaya without a governorate', () => {
  it.each(ENTITY_TYPES)('shows the wilaya name for %s', (entityType) => {
    const banner = mapEntityToBannerListing(entityType, 'x1', { title: 't', wilayaRef: bawshar })
    expect(banner?.governorate).toBe('بوشر')
  })

  it('keeps the governorate when the row has one', () => {
    const withRef = mapEntityToBannerListing('LISTING', 'x1', {
      title: 't',
      governorateRef: { nameAr: 'مسقط' },
      wilayaRef: bawshar,
    })
    expect(withRef?.governorate).toBe('مسقط')
    const withText = mapEntityToBannerListing('LISTING', 'x1', { title: 't', governorate: 'ظفار', wilayaRef: bawshar })
    expect(withText?.governorate).toBe('ظفار')
  })

  it('shows no place when the row has none', () => {
    expect(mapEntityToBannerListing('LISTING', 'x1', { title: 't' })?.governorate).toBeUndefined()
    expect(mapEntityToBannerListing('LISTING', 'x1', { title: 't', wilayaRef: null })?.governorate).toBeUndefined()
    expect(mapEntityToBannerListing('LISTING', 'x1', { title: 't', wilayaRef: { nameAr: '' } })?.governorate).toBeUndefined()
  })
})
