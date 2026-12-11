import {
  getCardPriceNegotiable,
  getCardSellerVerified,
  CardItemLike,
} from '../../utils/cardItemHelpers'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

describe('D-174b: Type Holes & Card Item Helpers', () => {
  describe('getCardPriceNegotiable - table-driven tests', () => {
    interface TestCase {
      description: string
      input: CardItemLike | null | undefined
      expected: boolean | undefined
    }

    const testCases: TestCase[] = [
      {
        description: '1. Field on item only (true)',
        input: { isPriceNegotiable: true },
        expected: true,
      },
      {
        description: '1. Field on item only (false)',
        input: { isPriceNegotiable: false },
        expected: false,
      },
      {
        description: '2. Field only on raw (true): the row is not read',
        input: { raw: { isPriceNegotiable: true } },
        expected: undefined,
      },
      {
        description: '2. Field only on raw (false): the row is not read',
        input: { raw: { isPriceNegotiable: false } },
        expected: undefined,
      },
      {
        description: '3. Field on both (item=false, raw=true -> item precedence)',
        input: { isPriceNegotiable: false, raw: { isPriceNegotiable: true } },
        expected: false,
      },
      {
        description: '3. Field on both (item=true, raw=false -> item precedence)',
        input: { isPriceNegotiable: true, raw: { isPriceNegotiable: false } },
        expected: true,
      },
      {
        description: '4. Field absent on both',
        input: { raw: {} },
        expected: undefined,
      },
      {
        description: '4. Field absent on both (no raw object)',
        input: {},
        expected: undefined,
      },
      {
        description: 'Edge case: null input',
        input: null,
        expected: undefined,
      },
      {
        description: 'Edge case: undefined input',
        input: undefined,
        expected: undefined,
      },
    ]

    testCases.forEach(({ description, input, expected }) => {
      it(description, () => {
        expect(getCardPriceNegotiable(input)).toBe(expected)
      })
    })
  })

  describe('getCardSellerVerified - table-driven tests', () => {
    interface TestCase {
      description: string
      input: CardItemLike | null | undefined
      expected: boolean
    }

    const testCases: TestCase[] = [
      {
        description: '1. Field on item only (true)',
        input: { isVerified: true },
        expected: true,
      },
      {
        description: '1. Field on item only (false)',
        input: { isVerified: false },
        expected: false,
      },
      {
        description: '2. Field only on raw (true): the row is not read',
        input: { raw: { isVerified: true } },
        expected: false,
      },
      {
        description: '2. Field only on raw user (true): the row is not read',
        input: { raw: { user: { isVerified: true } } },
        expected: false,
      },
      {
        description: '2. Field only on raw seller (true): the row is not read',
        input: { raw: { seller: { isVerified: true } } },
        expected: false,
      },
      {
        description: '3. Field on both (item=false, raw.isVerified=true -> item precedence)',
        input: { isVerified: false, raw: { isVerified: true } },
        expected: false,
      },
      {
        description: '3. Field on both (item=true, raw.isVerified=false -> item precedence)',
        input: { isVerified: true, raw: { isVerified: false } },
        expected: true,
      },
      {
        description: '3. Row owner flags are not read',
        input: {
          raw: {
            user: { isVerified: false },
            seller: { isVerified: true },
          },
        },
        expected: false,
      },
      {
        description: '4. Field absent on all',
        input: { raw: { user: {}, seller: {} } },
        expected: false,
      },
      {
        description: '4. Empty item',
        input: {},
        expected: false,
      },
      {
        description: 'Edge case: null input',
        input: null,
        expected: false,
      },
      {
        description: 'Edge case: undefined input',
        input: undefined,
        expected: false,
      },
    ]

    testCases.forEach(({ description, input, expected }) => {
      it(description, () => {
        expect(getCardSellerVerified(input)).toBe(expected)
      })
    })
  })

  /**
   * Cards only ever get a mapped item (every list hook maps its rows), so the old raw fallbacks
   * never ran past the mapped flags. For every row shape, the helpers on the mapped item give
   * what the old helpers gave on that same mapped item.
   */
  describe('Parity on mapped items', () => {
    type Loose = Record<string, unknown>
    const legacyNegotiable = (item: Loose) => {
      const rawData = ((item.raw as Loose | undefined) || item) as Loose
      return item.isPriceNegotiable ?? rawData.isPriceNegotiable
    }
    const legacyVerified = (item: Loose) => {
      const rawData = ((item.raw as Loose | undefined) || item) as Loose
      const owner = (key: string) => (rawData[key] as { isVerified?: boolean } | undefined)?.isVerified
      return Boolean(item.isVerified ?? rawData.isVerified ?? owner('user') ?? owner('seller') ?? false)
    }

    const rows: Loose[] = [
      { id: 'r1', isPriceNegotiable: true, user: { isVerified: true } },
      { id: 'r2', isPriceNegotiable: true, isVerified: true, user: { isVerified: false } },
      { id: 'r3', isPriceNegotiable: false, isVerified: false, seller: { isVerified: true } },
      { id: 'r4', isVerified: true },
      { id: 'r5' },
    ]
    const mappers = [
      ['mapListingToCard', mapListingToCard],
      ['mapBusToCard', mapBusToCard],
      ['mapEquipmentToCard', mapEquipmentToCard],
      ['mapPartToCard', mapPartToCard],
      ['mapServiceToCard', mapServiceToCard],
    ] as const

    it.each(mappers)('%s: the seller badge matches the old helper', (_name, mapper) => {
      rows.forEach((row) => {
        const mapped = mapper(row) as unknown as Loose
        expect(getCardSellerVerified(mapped as CardItemLike)).toBe(legacyVerified(mapped))
      })
    })

    // Only CarCard, BusCard and EquipCard show the negotiable flag.
    it.each(mappers.slice(0, 3))('%s: negotiable matches the old helper', (_name, mapper) => {
      rows.forEach((row) => {
        const mapped = mapper(row) as unknown as Loose
        expect(Boolean(getCardPriceNegotiable(mapped as CardItemLike))).toBe(Boolean(legacyNegotiable(mapped)))
      })
    })
  })
})
