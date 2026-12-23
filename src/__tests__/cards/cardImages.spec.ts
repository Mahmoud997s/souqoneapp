import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

const mappers = [
  ['mapListingToCard', mapListingToCard],
  ['mapBusToCard', mapBusToCard],
  ['mapEquipmentToCard', mapEquipmentToCard],
  ['mapPartToCard', mapPartToCard],
  ['mapServiceToCard', mapServiceToCard],
  ['mapOperatorToCard', mapOperatorToCard],
] as const

describe.each(mappers)('the pictures of a card, by %s', (_name, toCard) => {
  it.each([
    ['a list of addresses', { images: ['a.jpg', 'b.jpg'] }, ['a.jpg', 'b.jpg']],
    ['a list of picture rows', { images: [{ url: 'u.jpg' }, { path: 'p.jpg' }, { url: '', path: 'q.jpg' }] }, ['u.jpg', 'p.jpg', 'q.jpg']],
    ['entries with nothing in them', { images: [null, undefined, '', { url: '' }, {}, 'ok.jpg'] }, ['ok.jpg']],
    ['a list that gives nothing, beside one picture', { images: [{ url: '' }], imageUrl: 'single.jpg' }, []],
    ['one picture and no list', { imageUrl: 'url.jpg' }, ['url.jpg']],
    ['the other name of the one picture', { image: { url: 'obj.jpg' } }, ['obj.jpg']],
    ['both names of the one picture', { imageUrl: 'url.jpg', image: 'image.jpg' }, ['url.jpg']],
    ['an empty list beside one picture', { images: [], imageUrl: 'url.jpg' }, ['url.jpg']],
    ['a list beside one picture', { images: ['list.jpg'], imageUrl: 'single.jpg' }, ['list.jpg']],
    ['no list at all', { images: null }, []],
    ['nothing', {}, []],
  ])('from %s', (_case, row, expected) => {
    expect(toCard({ id: 'r1', ...row }).images).toEqual(expected)
  })
})
