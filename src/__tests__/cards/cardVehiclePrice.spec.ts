import { CardItemLike, getVehiclePriceLabel } from '../../utils/cardItemHelpers'

type Loose = Record<string, unknown>

/** Copy of the price block CarCard, BusCard and EquipCard used before the shared helper. */
function legacyPriceLabel(item: Loose, isRental: boolean, listingTypeStr: string): string {
  const rawData = (item.raw || item) as Loose
  let priceLabel = `${String(item.price)} ${item.currency === 'USD' ? '$' : 'ر.ع'}`
  if (item.priceText) {
    priceLabel = String(item.priceText)
  } else if (!item.price && !rawData.price && !rawData.dailyPrice && !rawData.monthlyPrice) {
    priceLabel = 'تواصل للسعر'
  } else {
    const p = item.price || rawData.price || rawData.dailyPrice || rawData.monthlyPrice || rawData.budgetMax
    priceLabel = `${String(p)} ${item.currency === 'USD' ? '$' : 'ر.ع'}`
    if (isRental) {
      if (item.priceLabel) {
        priceLabel += ` / ${String(item.priceLabel)}`
      } else if (rawData.dailyPrice) {
        priceLabel = `${String(rawData.dailyPrice)} ${item.currency === 'USD' ? '$' : 'ر.ع'} / يوم`
      } else if (rawData.monthlyPrice) {
        priceLabel = `${String(rawData.monthlyPrice)} ${item.currency === 'USD' ? '$' : 'ر.ع'} / شهر`
      }
    } else if (listingTypeStr === 'EQUIPMENT_WANTED' && rawData.budgetMax) {
      priceLabel = `الميزانية: ${String(rawData.budgetMax)} ${item.currency === 'USD' ? '$' : 'ر.ع'}`
    }
  }
  return priceLabel
}

/** F2a: the one intended difference from the legacy block is thousands separators on amounts. */
function withThousands(label: string): string {
  return label.replace(/\d{4,}/g, (digits) => Number(digits).toLocaleString('en-US'))
}

interface Case {
  description: string
  input: Loose
  isRental: boolean
  listingType: string
  expected: string
}

const cases: Case[] = [
  { description: 'priceText wins', input: { priceText: 'تواصل للسعر', price: 50 }, isRental: false, listingType: 'SALE', expected: 'تواصل للسعر' },
  { description: 'no price anywhere', input: { raw: { title: 'x' } }, isRental: false, listingType: 'SALE', expected: 'تواصل للسعر' },
  { description: 'only budgetMax still counts as no price', input: { raw: { budgetMax: 900 } }, isRental: false, listingType: 'EQUIPMENT_WANTED', expected: 'تواصل للسعر' },
  { description: 'sale price on item', input: { price: 4500 }, isRental: false, listingType: 'SALE', expected: '4,500 ر.ع' },
  { description: 'sale price in USD', input: { price: 12000, currency: 'USD' }, isRental: false, listingType: 'SALE', expected: '12,000 $' },
  { description: 'currency on raw is ignored', input: { raw: { price: 70, currency: 'USD' } }, isRental: false, listingType: 'SALE', expected: '70 ر.ع' },
  { description: 'zero item price falls back to raw price', input: { price: 0, raw: { price: 300 } }, isRental: false, listingType: 'SALE', expected: '300 ر.ع' },
  { description: 'rental with priceLabel', input: { price: 25, priceLabel: 'يوم' }, isRental: true, listingType: 'RENTAL', expected: '25 ر.ع / يوم' },
  { description: 'rental with raw dailyPrice beats item price', input: { price: 25, raw: { dailyPrice: '30' } }, isRental: true, listingType: 'RENTAL', expected: '30 ر.ع / يوم' },
  { description: 'rental with raw monthlyPrice only', input: { raw: { monthlyPrice: 600 } }, isRental: true, listingType: 'BUS_RENT', expected: '600 ر.ع / شهر' },
  { description: 'rental with no period', input: { price: 40 }, isRental: true, listingType: 'EQUIPMENT_RENT', expected: '40 ر.ع' },
  { description: 'daily price on a sale listing has no suffix', input: { raw: { dailyPrice: 30 } }, isRental: false, listingType: 'SALE', expected: '30 ر.ع' },
  { description: 'wanted shows the budget', input: { price: 100, raw: { budgetMax: 900 } }, isRental: false, listingType: 'EQUIPMENT_WANTED', expected: 'الميزانية: 900 ر.ع' },
  { description: 'Decimal string rental price gets separators', input: { raw: { dailyPrice: '1250.5' } }, isRental: true, listingType: 'RENTAL', expected: '1,250.5 ر.ع / يوم' },
  { description: 'wanted budget gets separators', input: { price: 100, raw: { budgetMax: 12000 } }, isRental: false, listingType: 'EQUIPMENT_WANTED', expected: 'الميزانية: 12,000 ر.ع' },
  { description: 'budget is ignored when not wanted', input: { price: 100, raw: { budgetMax: 900 } }, isRental: false, listingType: 'EQUIPMENT_SALE', expected: '100 ر.ع' },
]

describe('getVehiclePriceLabel', () => {
  it.each(cases)('$description', ({ input, isRental, listingType, expected }) => {
    const label = getVehiclePriceLabel(input as CardItemLike, {
      isRental,
      isWanted: listingType === 'EQUIPMENT_WANTED',
    })
    expect(label).toBe(expected)
  })

  it.each(cases)('matches the legacy card block except thousands separators: $description', ({ input, isRental, listingType }) => {
    const label = getVehiclePriceLabel(input as CardItemLike, {
      isRental,
      isWanted: listingType === 'EQUIPMENT_WANTED',
    })
    expect(label).toBe(withThousands(legacyPriceLabel(input, isRental, listingType)))
  })

  it('BusCard (no isWanted) never shows a budget', () => {
    const item = { price: 100, raw: { budgetMax: 900 } }
    expect(getVehiclePriceLabel(item, { isRental: false })).toBe('100 ر.ع')
  })
})
