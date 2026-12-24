import fs from 'fs'
import path from 'path'
import { sourceFilesIn } from '../helpers/cardFiles'

const ROOT = path.resolve(__dirname, '../../..')

/** What draws the page, and what its buttons do: the same for every section. */
const SHARED = [
  ...sourceFilesIn('src/features/listing-detail/components'),
  ...sourceFilesIn('src/features/listing-detail/hooks'),
  'src/features/listing-detail/model/buildDetailPage.ts',
]

/** A section named in a text or in a route. */
const SECTION_NAME = /['"`](car|bus|equipment|part|service|operator)s?['"`]|['"`]\/(cars|buses|equipment|parts|services)\b/

describe('the parts of the detail page know no section', () => {
  it.each(SHARED)('%s', (file) => {
    const named = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n').filter((line) => SECTION_NAME.test(line))
    expect(named).toEqual([])
  })
})
