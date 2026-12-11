import fs from 'fs'
import path from 'path'
import { getVehiclePriceLabel } from '../../utils/cardItemHelpers'
import { mapBusToCard, mapEquipmentToCard, mapListingToCard } from '../../utils/mappers'
import { formatPriceAmount, PRICE_ON_REQUEST } from '../../utils/numberFormat'
import { UnifiedCardItem } from '../../types/unified-card.types'

type Loose = Record<string, unknown>

/**
 * Copy of getVehiclePriceLabel before this change: it read the server row (`item.raw`)
 * for the rental periods and the wanted budget.
 */
function legacyVehiclePriceLabel(item: Loose, isRental: boolean, isWanted: boolean): string {
  if (item.priceText) return String(item.priceText)
  const raw = (item.raw && typeof item.raw === 'object' ? item.raw : item) as Loose
  if (!item.price && !raw.price && !raw.dailyPrice && !raw.monthlyPrice) return PRICE_ON_REQUEST
  const withCurrency = (amount: unknown) => formatPriceAmount(amount, item.currency)
  const base = withCurrency(item.price || raw.price || raw.dailyPrice || raw.monthlyPrice || raw.budgetMax)
  if (isRental) {
    if (item.priceLabel) return `${base} / ${String(item.priceLabel)}`
    if (raw.dailyPrice) return `${withCurrency(raw.dailyPrice)} / يوم`
    if (raw.monthlyPrice) return `${withCurrency(raw.monthlyPrice)} / شهر`
    return base
  }
  if (isWanted && raw.budgetMax) return `الميزانية: ${withCurrency(raw.budgetMax)}`
  return base
}

/** The rental and wanted flags each card computes from the mapped listing type. */
const CARD_FLAGS: Record<'car' | 'bus' | 'equipment', (type?: string) => { isRental: boolean; isWanted: boolean }> = {
  car: (type) => ({ isRental: type === 'RENTAL', isWanted: false }),
  bus: (type) => ({ isRental: type === 'BUS_RENT' || type === 'RENTAL', isWanted: false }),
  equipment: (type) => ({
    isRental: type === 'RENTAL' || type === 'EQUIPMENT_RENT',
    isWanted: type === 'EQUIPMENT_WANTED',
  }),
}

const MAPPERS = {
  car: mapListingToCard,
  bus: mapBusToCard,
  equipment: mapEquipmentToCard,
}

const LISTING_TYPES = {
  car: [{ listingType: 'SALE' }, { listingType: 'RENTAL' }, { listingType: 'WANTED' }],
  bus: [
    { busListingType: 'BUS_SALE' },
    { busListingType: 'BUS_SALE_WITH_CONTRACT' },
    { busListingType: 'BUS_RENT' },
  ],
  equipment: [
    { listingType: 'EQUIPMENT_SALE' },
    { listingType: 'EQUIPMENT_RENT' },
    { listingType: 'EQUIPMENT_WANTED' },
  ],
}

/** Prisma sends Decimal columns as strings, so the grid mixes strings, numbers and nulls. */
const AMOUNTS: unknown[] = [null, undefined, 0, '0.00', 25, '30.00', '1250.5']
const BUDGETS: unknown[] = [null, '900.00']

function serverRows(section: keyof typeof LISTING_TYPES): Loose[] {
  const rows: Loose[] = []
  for (const type of LISTING_TYPES[section]) {
    for (const price of AMOUNTS) {
      for (const dailyPrice of AMOUNTS) {
        for (const monthlyPrice of [null, '600.00', '0.00']) {
          for (const budgetMax of BUDGETS) {
            rows.push({ id: 'x', title: 't', ...type, price, dailyPrice, monthlyPrice, budgetMax, budgetMin: null })
          }
        }
      }
    }
  }
  return rows
}

/** A Decimal string such as "0.00" is truthy, so the old card read it as a price of zero. */
const isZeroText = (value: unknown) => typeof value === 'string' && !(parseFloat(value) > 0)

function withoutRaw(item: UnifiedCardItem): UnifiedCardItem {
  const copy: Loose = { ...item }
  delete copy.raw
  return copy as unknown as UnifiedCardItem
}

describe('getVehiclePriceLabel reads the mapped item only', () => {
  it.each(Object.keys(MAPPERS) as (keyof typeof MAPPERS)[])(
    '%s: the price line is the same without the server row',
    (section) => {
      const mismatches: string[] = []
      for (const row of serverRows(section)) {
        const mapped = MAPPERS[section](row)
        const flags = CARD_FLAGS[section](mapped.listingType)
        const withRow = getVehiclePriceLabel(mapped, flags)
        const flatOnly = getVehiclePriceLabel(withoutRaw(mapped), flags)
        if (withRow !== flatOnly) mismatches.push(`${JSON.stringify(row)} -> ${withRow} vs ${flatOnly}`)
      }
      expect(mismatches).toEqual([])
    },
  )

  it('a car for rent with a sale price and a daily price still shows the daily price', () => {
    const mapped = mapListingToCard({ id: 'c1', title: 'x', listingType: 'RENTAL', price: '5000.00', dailyPrice: '30.00' })
    expect(getVehiclePriceLabel(withoutRaw(mapped), { isRental: true })).toBe('30 ر.ع / يوم')
  })

  it('a car for rent with a sale price and a monthly price still shows the monthly price', () => {
    const mapped = mapListingToCard({ id: 'c1', title: 'x', listingType: 'RENTAL', price: 5000, monthlyPrice: '600.00' })
    expect(getVehiclePriceLabel(withoutRaw(mapped), { isRental: true })).toBe('600 ر.ع / شهر')
  })
})

describe('the mappers copy the rental period prices', () => {
  it.each([
    ['car', mapListingToCard],
    ['bus', mapBusToCard],
    ['equipment', mapEquipmentToCard],
  ] as const)('%s keeps a daily and monthly price above zero as numbers', (_section, map) => {
    const mapped = map({ id: 'x', title: 't', dailyPrice: '30.00', monthlyPrice: 600 })
    expect(mapped.dailyPrice).toBe(30)
    expect(mapped.monthlyPrice).toBe(600)
  })

  it.each([
    ['car', mapListingToCard],
    ['bus', mapBusToCard],
    ['equipment', mapEquipmentToCard],
  ] as const)('%s leaves out a missing, zero or unreadable period price', (_section, map) => {
    for (const value of [null, undefined, 0, '0.00', '', 'abc', -5]) {
      const mapped = map({ id: 'x', title: 't', dailyPrice: value, monthlyPrice: value })
      expect(mapped.dailyPrice).toBeUndefined()
      expect(mapped.monthlyPrice).toBeUndefined()
    }
  })
})

describe('parity with the old price line', () => {
  it.each(Object.keys(MAPPERS) as (keyof typeof MAPPERS)[])(
    '%s: same text for every row, except a zero period price written as text',
    (section) => {
      const mismatches: string[] = []
      for (const row of serverRows(section)) {
        const mapped = MAPPERS[section](row)
        const flags = CARD_FLAGS[section](mapped.listingType)
        const before = legacyVehiclePriceLabel(mapped as unknown as Loose, flags.isRental, flags.isWanted)
        const after = getVehiclePriceLabel(mapped, flags)
        if (before === after) continue
        const intended = flags.isRental && !mapped.priceLabel && (isZeroText(row.dailyPrice) || isZeroText(row.monthlyPrice))
        if (!intended) mismatches.push(`${JSON.stringify(row)} -> ${before} vs ${after}`)
      }
      expect(mismatches).toEqual([])
    },
  )

  it('a zero daily price written as text no longer shows "0 ر.ع / يوم"', () => {
    const mapped = mapListingToCard({ id: 'c1', title: 'x', listingType: 'RENTAL', price: 5000, dailyPrice: '0.00' })
    expect(legacyVehiclePriceLabel(mapped as unknown as Loose, true, false)).toBe('0 ر.ع / يوم')
    expect(getVehiclePriceLabel(mapped, { isRental: true })).toBe('5,000 ر.ع')
  })

  it('wanted equipment always gets its price line from the mapper', () => {
    for (const row of serverRows('equipment').filter((r) => r.listingType === 'EQUIPMENT_WANTED')) {
      const mapped = mapEquipmentToCard(row)
      expect(mapped.priceText).toBeTruthy()
      expect(getVehiclePriceLabel(mapped, { isRental: false })).toBe(mapped.priceText)
    }
  })
})

describe('the shared card helpers do not read the server row', () => {
  it('cardItemHelpers has no code that reads item.raw', () => {
    const source = fs.readFileSync(path.resolve(__dirname, '../../utils/cardItemHelpers.ts'), 'utf8')
    expect(source).not.toMatch(/\.raw\b/)
    expect(source).not.toMatch(/resolveRawPayload/)
  })
})
