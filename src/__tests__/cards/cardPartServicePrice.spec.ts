import { CardItemLike, getPartPriceLabel, getServicePriceLabel } from '../../utils/cardItemHelpers'
import { mapPartToCard, mapServiceToCard } from '../../utils/mappers'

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

/** Part rows as the server sends them; the card gets them through mapPartToCard. */
const partRowCases: Case[] = [
  { description: 'number price', input: { price: 1250 }, expected: '1,250 ر.ع' },
  { description: 'string price is parsed', input: { price: '2500.5' }, expected: '2,500.5 ر.ع' },
  { description: 'USD switches the symbol', input: { price: 40, currency: 'USD' }, expected: '40 $' },
  { description: 'zero price', input: { price: 0 }, expected: 'تواصل للسعر' },
  { description: 'null price', input: { price: null }, expected: 'تواصل للسعر' },
  { description: 'no price', input: {}, expected: 'تواصل للسعر' },
]

/** Card items built by hand: the helper reads only the flat fields. */
const partItemCases: Case[] = [
  { description: 'item price', input: { price: 85 }, expected: '85 ر.ع' },
  { description: 'USD on item switches the symbol', input: { price: 40, currency: 'USD' }, expected: '40 $' },
  { description: 'zero price falls back to priceText', input: { price: 0, priceText: 'حسب الطلب' }, expected: 'حسب الطلب' },
  { description: 'no price and no text', input: {}, expected: 'تواصل للسعر' },
  { description: 'a price only on raw is ignored', input: { raw: { price: 30 } }, expected: 'تواصل للسعر' },
]

/** Car service rows as the server sends them; the card gets them through mapServiceToCard. */
const serviceRowCases: Case[] = [
  { description: 'single price shows "from"', input: { priceFrom: 20 }, expected: 'من 20 ر.ع' },
  { description: 'higher priceTo shows a range', input: { priceFrom: 20, priceTo: 50 }, expected: '20 - 50 ر.ع' },
  { description: 'lower priceTo is ignored', input: { priceFrom: 20, priceTo: 10 }, expected: 'من 20 ر.ع' },
  { description: 'USD row', input: { priceFrom: 20, priceTo: 50, currency: 'USD' }, expected: '20 - 50 $' },
  { description: 'zero price', input: { priceFrom: 0 }, expected: 'تواصل للسعر' },
]

/** Card items built by hand: the helper reads only the flat fields. */
const serviceItemCases: Case[] = [
  { description: 'priceTo on the item shows a range', input: { price: 20, priceTo: 50 }, expected: '20 - 50 ر.ع' },
  { description: 'zero price falls back to priceText', input: { price: 0, priceText: 'تواصل للسعر' }, expected: 'تواصل للسعر' },
  { description: 'price on raw only is ignored', input: { raw: { price: 30 } }, expected: 'تواصل للسعر' },
  { description: 'priceTo on raw only is ignored', input: { price: 20, raw: { priceTo: 50 } }, expected: 'من 20 ر.ع' },
]

describe('getPartPriceLabel', () => {
  it.each(partRowCases)('server row through the mapper: $description', ({ input, expected }) => {
    expect(getPartPriceLabel(mapPartToCard(input))).toBe(expected)
  })

  it.each(partRowCases)('matches the legacy PartCard block that read raw: $description', ({ input }) => {
    const mapped = mapPartToCard(input)
    expect(getPartPriceLabel(mapped)).toBe(legacyPartPrice(mapped as unknown as Loose))
  })

  it.each(partItemCases)('card item: $description', ({ input, expected }) => {
    expect(getPartPriceLabel(input as CardItemLike)).toBe(expected)
  })
})

describe('getServicePriceLabel', () => {
  it.each(serviceRowCases)('server row through the mapper: $description', ({ input, expected }) => {
    expect(getServicePriceLabel(mapServiceToCard(input))).toBe(expected)
  })

  it.each(serviceRowCases)('matches the legacy ServiceCard block that read raw: $description', ({ input }) => {
    const mapped = mapServiceToCard(input)
    expect(getServicePriceLabel(mapped)).toBe(legacyServicePrice(mapped as unknown as Loose))
  })

  it.each(serviceItemCases)('card item: $description', ({ input, expected }) => {
    expect(getServicePriceLabel(input as CardItemLike)).toBe(expected)
  })
})
