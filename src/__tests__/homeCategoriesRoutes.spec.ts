import fs from 'fs'
import path from 'path'
import { HOME_CATEGORIES } from '../constants/homeCategories'

const APP = path.resolve(__dirname, '../../app')

/** The expo-router file a route opens: `/cars` is app/cars/index.tsx or app/cars.tsx. */
function routeFileExists(route: string): boolean {
  const rel = route.replace(/^\//, '')
  return [`${rel}.tsx`, `${rel}/index.tsx`].some((f) => fs.existsSync(path.join(APP, f)))
}

describe('home categories: one list, every entry opens a real page', () => {
  it('keeps the seven entries in order, browse all last as the action', () => {
    expect(HOME_CATEGORIES.map((c) => c.id)).toEqual(['cars', 'services', 'parts', 'equipment', 'buses', 'operators', 'browse'])
    expect(HOME_CATEGORIES.filter((c) => c.isAction).map((c) => c.id)).toEqual(['browse'])
  })

  it.each(HOME_CATEGORIES.map((c) => [c.id, c.route]))('%s opens %s, which exists in the app', (_id, route) => {
    expect(routeFileExists(route)).toBe(true)
  })
})
