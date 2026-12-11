import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Cleanup plan F1b: every list now hands the car, bus and equipment cards a
 * mapped `UnifiedCardItem`, so the cards accept only that shape. The old
 * `ListingCardInput` (raw `Listing` or mapped item) and the browse-screen
 * casts are gone.
 */
describe('card item shape (F1b)', () => {
  it('ListingCardInput no longer exists', () => {
    expect(read('src/types/unified-card.types.ts')).not.toMatch(/ListingCardInput/)
  })

  it.each([
    'src/components/cars/CarCard.tsx',
    'src/components/buses/BusCard.tsx',
    'src/components/cards/EquipCard.tsx',
    'src/components/parts/PartCard.tsx',
  ])('%s takes a UnifiedCardItem only', (rel) => {
    const src = read(rel)
    expect(src).toMatch(/\n {2}item: UnifiedCardItem\n/)
    expect(src).not.toMatch(/ListingCardInput/)
    expect(src).not.toMatch(/CardItemLike/)
  })

  it.each(['app/buses/browse.tsx', 'app/equipment/browse.tsx'])(
    '%s passes the card its mapped item with no cast to Listing',
    (rel) => {
      const src = read(rel)
      expect(src).not.toMatch(/as unknown as Listing/)
      expect(src).not.toMatch(/\bListing\b(?!Tabs)/)
    },
  )

  it('ServiceHorizontalList takes typed UnifiedCardItem rows with no any', () => {
    const src = read('src/components/services/ServiceHorizontalList.tsx')
    expect(src).not.toMatch(/\bany\b/)
    expect(src).toMatch(/data: UnifiedCardItem\[\]/)
    expect(src).toMatch(/onPressItem: \(item: UnifiedCardItem\) => void/)
  })
})
