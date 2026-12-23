import fs from 'fs'
import path from 'path'
import { newCardFiles } from '../helpers/newCardFiles'

const ROOT = path.resolve(__dirname, '../../..')

/**
 * Only the mappers read the server row (`item.raw`). A card shows what its mapper put on the
 * flat card item, so a field the card needs is added to the mapper, never read from `raw`.
 */
const CARDS_WITHOUT_RAW = [
  'src/components/cars/CarCard.tsx',
  'src/components/buses/BusCard.tsx',
  'src/components/cards/EquipCard.tsx',
  'src/components/parts/PartCard.tsx',
  'src/components/services/ServiceCard.tsx',
  'src/components/ui/ListingCardBase.tsx',
  'src/components/cards/OperatorCard.tsx',
  ...newCardFiles(),
]

describe('Cards do not read the server row', () => {
  it.each(CARDS_WITHOUT_RAW)('%s never mentions raw', (file) => {
    const offenders = fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .split('\n')
      .map((line, index) => ({ line: line.trim(), number: index + 1 }))
      .filter(({ line }) => /\braw/i.test(line))
      .map(({ line, number }) => `${file}:${number}: ${line}`)
    expect(offenders).toEqual([])
  })
})
