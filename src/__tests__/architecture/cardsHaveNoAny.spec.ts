import fs from 'fs'
import path from 'path'
import { cardFiles } from '../helpers/cardFiles'

const ROOT = path.resolve(__dirname, '../../..')

/**
 * The cards take the mapped card item
 * (UnifiedCardItem), so a wrong field name is a type error, not a blank line on a card.
 */
const TYPED_CARD_FILES = [
  'src/utils/cardItemHelpers.ts',
  ...cardFiles(),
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

  it.each(cardFiles())('%s has no type cast', (file) => {
    const casts = fs
      .readFileSync(path.join(ROOT, file), 'utf8')
      .split('\n')
      .filter((line) => !/^\s*(\/\/|\*|\/\*|import )/.test(line) && TYPE_CAST.test(line))
    expect(casts).toEqual([])
  })

})
