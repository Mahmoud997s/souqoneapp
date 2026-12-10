import { getCardItemDetailsField, getCardItemField, type CardItemLike } from '../../utils/cardItemHelpers'

type Row = Record<string, unknown>

/** The `any` reads the cards used before stage 3.7, copied as they were. */
const legacy = {
  field: (item: Row, key: string) => item[key],
  details: (item: Row, key: string) => (item.details as Row | null | undefined)?.[key],
}

const detailsValues: unknown[] = [
  { capacity: 30, busType: 'MINI', condition: 'USED', hoursUsed: 1200 },
  { capacity: 0, condition: '' },
  {},
  [{ icon: 'car', value: '2020' }],
  null,
  undefined,
  'not an object',
  42,
]
const keys = ['capacity', 'busType', 'condition', 'hoursUsed', 'length']

const cases = detailsValues.flatMap((details) =>
  keys.map((key) => ({ item: { id: '1', title: 't', details } as Row, key }))
)

describe('getCardItemDetailsField matches the old `(item as any).details?.[key]` read (stage 3.7)', () => {
  it.each(cases)('details=$item.details key=$key', ({ item, key }) => {
    expect(getCardItemDetailsField(item as CardItemLike, key)).toEqual(legacy.details(item, key))
  })

  it('reads the raw row values the cards use', () => {
    const item = { id: '1', title: 't', details: { capacity: 30, condition: 'USED' } } as CardItemLike
    expect(getCardItemDetailsField(item, 'capacity')).toBe(30)
    expect(getCardItemDetailsField(item, 'condition')).toBe('USED')
    expect(getCardItemDetailsField(item, 'hoursUsed')).toBeUndefined()
  })

  it('returns undefined for a mapped item, whose details is a list of pills', () => {
    const item = { id: '1', title: 't', images: [], details: [{ icon: 'car', value: '2020' }] } as CardItemLike
    expect(getCardItemDetailsField(item, 'condition')).toBeUndefined()
  })
})

describe('getCardItemField matches the old `(item as any)[key]` read (stage 3.7)', () => {
  const item: Row = { id: '1', title: 't', category: 'equipment', partNumber: 'A-1', isOriginal: false, yearFrom: 0 }

  it.each(['category', 'partNumber', 'isOriginal', 'yearFrom', 'missing'])('key=%s', (key) => {
    expect(getCardItemField(item as CardItemLike, key)).toBe(legacy.field(item, key))
  })
})
