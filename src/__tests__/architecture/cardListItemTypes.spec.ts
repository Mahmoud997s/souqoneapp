import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(__dirname, '../../..')

const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Problems list item 11: the home sections receive mapped `UnifiedCardItem` rows
 * from their hooks, so the card item they pass on must be typed as that, not
 * `any` or a cast.
 */
describe('card list item types (item 11)', () => {
  it('home section cards take a typed UnifiedCardItem', () => {
    const src = read('app/(tabs)/index.tsx')
    expect(src).toMatch(/export interface HomeCustomCardProps \{\n {2}item: UnifiedCardItem\n/)
    expect(src).not.toMatch(/item=\{item as any\}/)
  })
})
