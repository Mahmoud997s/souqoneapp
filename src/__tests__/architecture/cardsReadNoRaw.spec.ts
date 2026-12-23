import fs from 'fs'
import path from 'path'
import { cardFiles } from '../helpers/cardFiles'

const ROOT = path.resolve(__dirname, '../../..')

/**
 * Only the mappers read the server row (`item.raw`). A card shows what its mapper put on the
 * flat card item, so a field the card needs is added to the mapper, never read from `raw`.
 */
describe('Cards do not read the server row', () => {
  it.each(cardFiles())('%s never mentions raw', (file) => {
    const offenders = fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .split('\n')
      .map((line, index) => ({ line: line.trim(), number: index + 1 }))
      .filter(({ line }) => /\braw/i.test(line))
      .map(({ line, number }) => `${file}:${number}: ${line}`)
    expect(offenders).toEqual([])
  })
})
