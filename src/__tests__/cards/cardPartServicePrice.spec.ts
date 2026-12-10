import { CardItemLike, getPartPriceLabel, getServicePriceLabel } from '../../utils/cardItemHelpers'

type Loose = Record<string, unknown>

/** Copy of PartCard's price block before the shared helper. */
function legacyPartPrice(item: Loose): string {
  const rawData = (item.raw || item) as Loose
  const rawPrice = rawData.price ?? item.price
  const priceNum = parseFloat(String(rawPrice ?? '0'))
  const currency = rawData.currency === 'USD' || item.currency === 'USD' ? '$' : 'ر.ع'
  let priceLabel = 'تواصل للسعر'
  if (priceNum > 0) {
    priceLabel = `${priceNum.toLocaleString('en-US')} ${currency}`
  } else if (item.priceText) {
    priceLabel = String(item.priceText)
  }
  return priceLabel
}

/** Copy of ServiceCard's price block before the shared helper. */
function legacyServicePrice(item: Loose): string {
  const rawData = (item.raw || {}) as Loose
  const price = item.price as number | undefined
  const priceTo = rawData.priceTo as number | undefined
  let priceLabel = 'تواصل للسعر'
  if (price && price > 0) {
    if (priceTo && priceTo > price) {
      priceLabel = `${price} - ${priceTo} ${item.currency === 'USD' ? '$' : 'ر.ع'}`
    } else {
      priceLabel = `من ${price} ${item.currency === 'USD' ? '$' : 'ر.ع'}`
    }
  } else if (item.priceText) {
    priceLabel = String(item.priceText)
  }
  return priceLabel
}

interface Case {
  description: string
  input: Loose
  expected: string
}

const partCases: Case[] = [
  { description: 'raw price beats item price', input: { price: 10, raw: { price: 1250 } }, expected: '1,250 ر.ع' },
  { description: 'item price when raw has none', input: { price: 85, raw: { title: 'x' } }, expected: '85 ر.ع' },
  { description: 'string price is parsed', input: { raw: { price: '2500.5' } }, expected: '2,500.5 ر.ع' },
  { description: 'USD on raw switches the symbol', input: { raw: { price: 40, currency: 'USD' } }, expected: '40 $' },
  { description: 'USD on item switches the symbol', input: { currency: 'USD', raw: { price: 40 } }, expected: '40 $' },
  { description: 'real price beats priceText', input: { priceText: 'تواصل للسعر', raw: { price: 60 } }, expected: '60 ر.ع' },
  { description: 'zero price falls back to priceText', input: { priceText: 'حسب الطلب', raw: { price: 0 } }, expected: 'حسب الطلب' },
  { description: 'null raw price uses item price', input: { price: 70, raw: { price: null } }, expected: '70 ر.ع' },
  { description: 'no price and no text', input: { raw: {} }, expected: 'تواصل للسعر' },
  { description: 'raw part row without raw field', input: { price: 15 }, expected: '15 ر.ع' },
]

const serviceCases: Case[] = [
  { description: 'single price shows "from"', input: { price: 20, raw: {} }, expected: 'من 20 ر.ع' },
  { description: 'higher priceTo shows a range', input: { price: 20, raw: { priceTo: 50 } }, expected: '20 - 50 ر.ع' },
  { description: 'lower priceTo is ignored', input: { price: 20, raw: { priceTo: 10 } }, expected: 'من 20 ر.ع' },
  { description: 'USD on item', input: { price: 20, currency: 'USD', raw: { priceTo: 50 } }, expected: '20 - 50 $' },
  { description: 'priceTo on the item itself is ignored', input: { price: 20, priceTo: 50 }, expected: 'من 20 ر.ع' },
  { description: 'zero price falls back to priceText', input: { price: 0, priceText: 'تواصل للسعر' }, expected: 'تواصل للسعر' },
  { description: 'price on raw only is ignored', input: { raw: { price: 30 } }, expected: 'تواصل للسعر' },
]

describe('getPartPriceLabel', () => {
  it.each(partCases)('$description', ({ input, expected }) => {
    expect(getPartPriceLabel(input as CardItemLike)).toBe(expected)
  })

  it.each(partCases)('matches the legacy PartCard block: $description', ({ input }) => {
    expect(getPartPriceLabel(input as CardItemLike)).toBe(legacyPartPrice(input))
  })
})

describe('getServicePriceLabel', () => {
  it.each(serviceCases)('$description', ({ input, expected }) => {
    expect(getServicePriceLabel(input as CardItemLike)).toBe(expected)
  })

  it.each(serviceCases)('matches the legacy ServiceCard block: $description', ({ input }) => {
    expect(getServicePriceLabel(input as CardItemLike)).toBe(legacyServicePrice(input))
  })
})
