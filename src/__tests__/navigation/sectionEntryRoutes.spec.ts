import fs from 'node:fs'
import path from 'node:path'
import { redirectSystemPath } from '../../../app/+native-intent'
import { HOME_CATEGORIES } from '../../constants/homeCategories'

const ROOT = path.resolve(__dirname, '../../..')
const SECTIONS = ['cars', 'services', 'parts', 'equipment', 'buses']

/** The app's own code: tests and the sections kept out of the app aside. */
function sourceFiles(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) return ['__tests__', '_parked'].includes(entry.name) ? [] : sourceFiles(file)
    return /(?<!\.(spec|test))\.tsx?$/.test(entry.name) ? [file] : []
  })
}

describe('a section opens on its browse page', () => {
  it.each(SECTIONS)('%s from the home', (section) => {
    expect(HOME_CATEGORIES.find(({ id }) => id === section)?.route).toBe(`/${section}/browse`)
  })

  it('no page sends anyone to a section without its browse page', () => {
    const bareSection = /(router\.\w+\(|[rR]oute=|pathname:|route:)\s*['"`]\/(cars|services|parts|equipment|buses)\/?['"`?]/
    const leftovers = [...sourceFiles('app'), ...sourceFiles('src')].filter((file) =>
      bareSection.test(fs.readFileSync(path.join(ROOT, file), 'utf8'))
    )
    expect(leftovers).toEqual([])
  })
})

describe('links from outside the app', () => {
  it.each(SECTIONS)('the front page of %s on the website opens its browse page', (section) => {
    const browse = `/${section}/browse`
    expect(redirectSystemPath({ path: `https://souqoneom.com/${section}`, initial: true })).toBe(browse)
    expect(redirectSystemPath({ path: `https://souqoneom.com/${section}/`, initial: false })).toBe(browse)
    expect(redirectSystemPath({ path: `souqone://${section}`, initial: true })).toBe(browse)
    expect(redirectSystemPath({ path: `/${section}`, initial: true })).toBe(browse)
  })

  it('keeps what the link filters by', () => {
    expect(redirectSystemPath({ path: 'https://souqoneom.com/cars?make=Toyota', initial: true })).toBe(
      '/cars/browse?make=Toyota'
    )
  })

  it.each([
    'https://souqoneom.com/',
    'https://souqoneom.com/cars/123',
    'https://souqoneom.com/cars/browse?make=Toyota',
    'https://souqoneom.com/s/cars/123',
    'https://souqoneom.com/operators',
    'souqone://cars/123',
    'souqone:///',
    '/chat/7',
  ])('leaves %s alone', (link) => {
    expect(redirectSystemPath({ path: link, initial: true })).toBe(link)
  })
})
