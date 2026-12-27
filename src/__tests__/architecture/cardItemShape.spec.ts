import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Cleanup plan F1b: every list hands its cards a
 * mapped `UnifiedCardItem`, so the cards accept only that shape. The old
 * `ListingCardInput` (raw `Listing` or mapped item) is gone.
 */
describe('card item shape (F1b)', () => {
  it('ListingCardInput no longer exists', () => {
    expect(read('src/types/unified-card.types.ts')).not.toMatch(/ListingCardInput/)
  })

  it.each(['src/components/cards/ListingCard.tsx', 'src/components/cards/OperatorCard.tsx'])('%s takes a UnifiedCardItem only', (rel) => {
    const src = read(rel)
    expect(src).toMatch(/\n {2}item: UnifiedCardItem\n/)
    expect(src).not.toMatch(/ListingCardInput/)
    expect(src).not.toMatch(/CardItemLike/)
  })
})
