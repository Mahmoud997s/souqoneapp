import { removeCachedRow } from '../removeCachedRow'

const mine = { id: 'mine' }
const other = { id: 'other' }

describe('removeCachedRow', () => {
  it.each([
    ['rows', [mine, other], [other]],
    ['a page of rows', { items: [mine, other], total: 2 }, { items: [other], total: 2 }],
    ['a page as the server sends it', { data: { items: [other, mine] } }, { data: { items: [other] } }],
    ['pages', { pages: [{ items: [other] }, { items: [mine] }], pageParams: [1, 2] }, { pages: [{ items: [other] }, { items: [] }], pageParams: [1, 2] }],
    ['nothing cached yet', undefined, undefined],
  ])('takes the row out of %s', (_shape, cached, left) => {
    expect(removeCachedRow(cached, 'mine')).toEqual(left)
  })
})
