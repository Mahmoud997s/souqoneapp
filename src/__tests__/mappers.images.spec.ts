import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../utils/mappers'

const mappers = {
  mapListingToCard,
  mapServiceToCard,
  mapPartToCard,
  mapBusToCard,
  mapEquipmentToCard,
  mapOperatorToCard,
}

const baseRow = { id: 'r1', title: 'إعلان', price: 100 }

describe.each(Object.entries(mappers))('%s images', (_name, map) => {
  it('skips a null or undefined image instead of throwing', () => {
    const row = { ...baseRow, images: [null, { url: 'https://img.test/a.jpg' }, undefined, 'https://img.test/b.jpg'] }
    expect(() => map(row)).not.toThrow()
    expect(map(row).images).toEqual(['https://img.test/a.jpg', 'https://img.test/b.jpg'])
  })

  it('keeps the existing rules for the other entries', () => {
    const row = {
      ...baseRow,
      images: [{ url: 'https://img.test/u.jpg' }, { path: 'https://img.test/p.jpg' }, { url: '', path: 'https://img.test/x.jpg' }, '', {}],
    }
    expect(map(row).images).toEqual(['https://img.test/u.jpg', 'https://img.test/p.jpg'])
  })

  it('returns no images when the row has none', () => {
    expect(map({ ...baseRow, images: null }).images).toEqual([])
    expect(map(baseRow).images).toEqual([])
  })
})
