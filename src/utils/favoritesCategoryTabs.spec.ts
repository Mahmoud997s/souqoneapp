import { favoriteTypesOf } from './favoriteCard'
import { FAVORITES_CATEGORY_FILTERS, normalizeFavoritesTabParam } from './favoritesCategoryTabs'

describe('the tabs of the favorites', () => {
  it('lists the sections in the order the page shows them, with none for the operators', () => {
    expect(FAVORITES_CATEGORY_FILTERS.map((f) => f.id)).toEqual(['all', 'cars', 'services', 'parts', 'buses', 'equipment'])
  })

  it('gives every tab a type to ask for, and "all" every type once', () => {
    const tabs = FAVORITES_CATEGORY_FILTERS.map((f) => f.id).filter((id) => id !== 'all')
    const perTab = tabs.flatMap((tab) => favoriteTypesOf(tab).split(','))
    expect(perTab.sort()).toEqual(favoriteTypesOf('all').split(',').sort())
  })

  it.each([
    ['cars', 'cars'],
    ['سيارات', 'cars'],
    ['خدمات', 'services'],
    ['قطع غيار', 'parts'],
    ['باصات', 'buses'],
    ['معدات', 'equipment'],
    ['  سيارات  ', 'cars'],
    ['الكل', 'all'],
    ['', 'all'],
    ['jobs', 'all'],
    ['unknown', 'all'],
  ])('reads ?tab=%s as %s', (asked, tab) => {
    expect(normalizeFavoritesTabParam(asked)).toBe(tab)
  })

  it('reads the first of a repeated tab, and none as "all"', () => {
    expect(normalizeFavoritesTabParam(['سيارات'])).toBe('cars')
    expect(normalizeFavoritesTabParam(undefined)).toBe('all')
  })
})
