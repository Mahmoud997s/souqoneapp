import { CardItemLike, getServicePriceLabel } from '../../utils/cardItemHelpers'
import { mapServiceToCard } from '../../utils/mappers'
import { PRICE_ON_REQUEST } from '../../utils/numberFormat'
import { formatServicePrice } from '../../screens/services/utils/serviceFormatters'

/**
 * A service whose lowest price is 0 but whose highest price is positive (the API allows
 * priceFrom 0, priceTo Y) shows "حتى Y ر.ع" instead of the contact-for-price text.
 * Every list (browse, search, favorites, my listings, public profile, similar services)
 * goes through mapServiceToCard + getServicePriceLabel; the detail page uses formatServicePrice.
 */
describe('service price "حتى Y" when only the highest price is set', () => {
  describe('cards (mapServiceToCard + getServicePriceLabel)', () => {
    const label = (row: Record<string, unknown>) =>
      getServicePriceLabel(mapServiceToCard({ id: 'srv-1', title: 'غسيل', ...row }))

    it('priceFrom 0 and priceTo 20 shows "حتى 20 ر.ع"', () => {
      expect(label({ priceFrom: 0, priceTo: 20 })).toBe('حتى 20 ر.ع')
    })

    it('reads decimal strings from the API', () => {
      expect(label({ priceFrom: '0', priceTo: '20.5' })).toBe('حتى 20.5 ر.ع')
    })

    it('no priceFrom and priceTo 1500 shows "حتى 1,500 ر.ع"', () => {
      expect(label({ priceFrom: null, priceTo: 1500 })).toBe('حتى 1,500 ر.ع')
    })

    it('keeps the contact-for-price text when there is no positive price at all', () => {
      expect(label({ priceFrom: 0, priceTo: 0 })).toBe(PRICE_ON_REQUEST)
      expect(label({ priceFrom: 0, priceTo: null })).toBe(PRICE_ON_REQUEST)
      expect(label({})).toBe(PRICE_ON_REQUEST)
    })

    it('leaves a positive priceFrom exactly as before', () => {
      expect(label({ priceFrom: 10, priceTo: 20 })).toBe('10 - 20 ر.ع')
      expect(label({ priceFrom: 10, priceTo: null })).toBe('من 10 ر.ع')
      expect(label({ priceFrom: 10, priceTo: 10 })).toBe('من 10 ر.ع')
    })

    it('a hand-built card item with only raw.priceTo shows "حتى"', () => {
      const item = { price: undefined, priceText: PRICE_ON_REQUEST, raw: { priceTo: 20 } }
      expect(getServicePriceLabel(item as CardItemLike)).toBe('حتى 20 ر.ع')
    })
  })

  describe('detail page (formatServicePrice)', () => {
    it('priceFrom 0 and priceTo 20 shows a single "حتى 20 ر.ع" badge', () => {
      const price = formatServicePrice(0, 20, undefined, 'OMR')
      expect(price.amountLabel).toBe('حتى 20 ر.ع')
      expect(price.isRange).toBe(false)
      expect(price.typeLabel).toBeUndefined()
    })

    it('reads decimal strings and a missing priceFrom', () => {
      expect(formatServicePrice(null, '20.5', undefined, 'OMR').amountLabel).toBe('حتى 20.5 ر.ع')
    })

    it('keeps the contact-for-price text when there is no positive price at all', () => {
      expect(formatServicePrice(0, 0, undefined, 'OMR').amountLabel).toBe(PRICE_ON_REQUEST)
      expect(formatServicePrice(null, null, undefined).amountLabel).toBe(PRICE_ON_REQUEST)
    })

    it('leaves a positive priceFrom exactly as before', () => {
      expect(formatServicePrice(10, 20, undefined, 'OMR').amountLabel).toBe('10 - 20 ر.ع')
      expect(formatServicePrice(10, null, undefined, 'OMR').amountLabel).toBe('10 ر.ع')
    })
  })
})
