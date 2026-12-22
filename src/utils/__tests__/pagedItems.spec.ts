import { itemsOfPages, uniqueBy } from '../pagedItems'

const ads = (...ids: string[]) => ids.map((id) => ({ id }))

describe('itemsOfPages', () => {
  it.each([
    ['no page yet', undefined, []],
    ['one empty page', [[]], []],
    ['pages that share no ad', [ads('a', 'b'), ads('c')], ['a', 'b', 'c']],
    ['an ad pushed to the next page by a new one', [ads('a', 'b'), ads('b', 'c')], ['a', 'b', 'c']],
  ])('%s: every ad comes once, in order', (_case, pages, expected) => {
    expect(itemsOfPages(pages, (page) => page).map(({ id }) => id)).toEqual(expected)
  })

  it('keeps the copy that is already on screen, so its card does not render again', () => {
    const shown = { id: 'a', title: 'old' }

    const [kept] = itemsOfPages([[shown], [{ id: 'a', title: 'new' }]], (page) => page)

    expect(kept).toBe(shown)
  })
})

it('uniqueBy tells items with one id and two types apart', () => {
  const hits = [{ type: 'car', id: '1' }, { type: 'part', id: '1' }, { type: 'car', id: '1' }]

  expect(uniqueBy(hits, ({ type, id }) => `${type}:${id}`)).toEqual(hits.slice(0, 2))
})
