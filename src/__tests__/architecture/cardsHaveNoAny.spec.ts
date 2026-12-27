import fs from 'fs'
import path from 'path'
import { cardFiles, sourceFilesIn } from '../helpers/cardFiles'

const ROOT = path.resolve(__dirname, '../../..')

/** The home, the detail page, the browse page, the cards, and what turns a server row into a card: a wrong field name is a type error, not a blank line. */
const TYPED_FILES = [
  ...cardFiles(),
  ...sourceFilesIn('src/features/home'),
  ...sourceFilesIn('src/features/listing-detail'),
  ...sourceFilesIn('src/features/browse'),
  ...sourceFilesIn('src/components/states'),
  ...sourceFilesIn('src/components/location'),
  ...sourceFilesIn('src/components/ui/motion'),
  ...sourceFilesIn('src/services/location'),
  'src/components/ui/IconRing.tsx',
  'src/components/ui/SheetFrame.tsx',
  'src/constants/brandLogos.ts',
  'src/hooks/useIsOnline.ts',
  'src/hooks/useLocations.ts',
  'src/hooks/useRepeat.ts',
  'src/hooks/useRetryOnline.ts',
  'src/hooks/useSlowLoad.ts',
  'src/services/deviceId.ts',
  'src/utils/cardItemHelpers.ts',
  'src/utils/cardRow.ts',
  'src/utils/countAr.ts',
  'src/utils/favoriteCard.ts',
  'src/utils/fields.ts',
  'src/utils/isOwnListing.ts',
  'src/utils/mappers.ts',
  'src/utils/requestErrorKind.ts',
  'src/utils/search/searchCards.ts',
]

/** A name, a type or a shape after `as`; `as const` is not a cast. */
const TYPE_CAST = /[\w)\]}] as (?!const\b)[A-Za-z{(]/
const ANY_TYPE = /:\s*any\b|<any>|\bas any\b|\bany\[\]/

/** The code of a file, with no comments, imports or texts. */
function codeLines(file: string): string[] {
  return fs
    .readFileSync(path.join(ROOT, file), 'utf8')
    .replace(/^import [^']*'[^']*'/gm, '')
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
    .map((line) => line.replace(/'[^']*'|`[^`]*`|\/\/.*/g, "''"))
}

describe('the home, the detail page, the browse page and the cards are typed all the way', () => {
  it.each(TYPED_FILES)('%s', (file) => {
    const offenders = codeLines(file).filter((line) => ANY_TYPE.test(line) || TYPE_CAST.test(line))
    expect(offenders).toEqual([])
  })
})
