import { getCardItemField, type CardItemLike } from '../../utils/cardItemHelpers'

type Row = Record<string, unknown>

/** The `any` reads the cards used before stage 3.7, copied as they were. */
const legacy = {
  field: (item: Row, key: string) => item[key],
}

describe('getCardItemField matches the old `(item as any)[key]` read (stage 3.7)', () => {
  const item: Row = { id: '1', title: 't', category: 'equipment', partNumber: 'A-1', isOriginal: false, yearFrom: 0 }

  it.each(['category', 'partNumber', 'isOriginal', 'yearFrom', 'missing'])('key=%s', (key) => {
    expect(getCardItemField(item as CardItemLike, key)).toBe(legacy.field(item, key))
  })
})
