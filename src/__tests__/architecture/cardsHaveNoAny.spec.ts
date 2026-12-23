import fs from 'fs'
import path from 'path'
import { newCardFiles } from '../helpers/newCardFiles'

const ROOT = path.resolve(__dirname, '../../..')

/**
 * The listing cards, the operator card and the base card take the mapped card item
 * (UnifiedCardItem), so a wrong field name is a type error, not a blank line on a card.
 */
const TYPED_CARD_FILES = [
  'src/components/cars/CarCard.tsx',
  'src/components/buses/BusCard.tsx',
  'src/components/cards/EquipCard.tsx',
  'src/components/parts/PartCard.tsx',
  'src/components/services/ServiceCard.tsx',
  'src/components/ui/ListingCardBase.tsx',
  'src/components/cards/OperatorCard.tsx',
  'src/components/cards/operator/OperatorCardActions.tsx',
  'src/components/cards/operator/OperatorCardHeader.tsx',
  'src/utils/cardItemHelpers.ts',
  ...newCardFiles(),
]

/** `as const` and a renamed import are not casts. */
const TYPE_CAST = /\bas (?!const\b)[A-Za-z{(]/

const ANY_TYPE = /:\s*any\b|<any>|\bas any\b|\bany\[\]/

describe('Card files declare no any', () => {
  it.each(TYPED_CARD_FILES)('%s', (file) => {
    const offenders = fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .split('\n')
      .map((line, index) => ({ line: line.trim(), number: index + 1 }))
      .filter(({ line }) => !line.startsWith('//') && !line.startsWith('*') && ANY_TYPE.test(line))
      .map(({ line, number }) => `${file}:${number}: ${line}`)
    expect(offenders).toEqual([])
  })

  it.each(newCardFiles())('%s has no type cast', (file) => {
    const casts = fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .split('\n')
      .filter((line) => !/^\s*(\/\/|\*|\/\*|import )/.test(line) && TYPE_CAST.test(line))
    expect(casts).toEqual([])
  })

  it('the operator card takes the mapped card item', () => {
    const source = fs.readFileSync(path.join(ROOT, 'src/components/cards/OperatorCard.tsx'), 'utf8')
    expect(source).toMatch(/^\s*item: UnifiedCardItem$/m)
  })

  it('the base card takes the mapped card item', () => {
    const source = fs.readFileSync(path.join(ROOT, 'src/components/ui/ListingCardBase.tsx'), 'utf8')
    expect(source).toMatch(/^\s*item: UnifiedCardItem$/m)
  })
})
