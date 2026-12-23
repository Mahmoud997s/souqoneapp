import { getCardImages } from '../../utils/cardItemHelpers'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

it('an empty mapped list of photos stays empty even when the row has photos', () => {
  expect(getCardImages({ id: 'c1', title: 'x', images: [], raw: { images: ['row.jpg'], imageUrl: 'row-url.jpg' } })).toEqual([])
})

const MAPPERS = [
  ['mapListingToCard', mapListingToCard],
  ['mapBusToCard', mapBusToCard],
  ['mapEquipmentToCard', mapEquipmentToCard],
  ['mapPartToCard', mapPartToCard],
  ['mapServiceToCard', mapServiceToCard],
] as const

describe('Mappers keep a single picture when the row has no image list', () => {
  it.each(MAPPERS)('%s: imageUrl', (_name, mapper) => {
    expect(mapper({ id: 'r1', imageUrl: 'one.jpg' }).images).toEqual(['one.jpg'])
  })

  it.each(MAPPERS)('%s: image', (_name, mapper) => {
    expect(mapper({ id: 'r1', image: { url: 'obj.jpg' } }).images).toEqual(['obj.jpg'])
  })

  it.each(MAPPERS)('%s: imageUrl beats image', (_name, mapper) => {
    expect(mapper({ id: 'r1', imageUrl: 'url.jpg', image: 'image.jpg' }).images).toEqual(['url.jpg'])
  })

  it.each(MAPPERS)('%s: a list wins over the single picture', (_name, mapper) => {
    expect(mapper({ id: 'r1', images: [{ url: 'list.jpg' }], imageUrl: 'single.jpg' }).images).toEqual(['list.jpg'])
  })
})
