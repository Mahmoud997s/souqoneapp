import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

const MAPPERS = {
  listing: mapListingToCard,
  service: mapServiceToCard,
  part: mapPartToCard,
  bus: mapBusToCard,
  equipment: mapEquipmentToCard,
  operator: mapOperatorToCard,
}

describe('the mappers copy the owner', () => {
  it.each(Object.keys(MAPPERS) as (keyof typeof MAPPERS)[])('%s keeps the owner id and the backend answer', (section) => {
    const map = MAPPERS[section]
    expect(map({ id: 'x', userId: 'u7' }).ownerId).toBe('u7')
    expect(map({ id: 'x', authorId: 'u8' }).ownerId).toBe('u8')
    expect(map({ id: 'x', seller: { id: 'u9' } }).ownerId).toBe('u9')
    expect(map({ id: 'x' }).ownerId).toBeUndefined()
    expect(map({ id: 'x', isOwn: true }).isOwn).toBe(true)
    expect(map({ id: 'x', isOwn: false }).isOwn).toBe(false)
    expect(map({ id: 'x', isOwn: 'yes' }).isOwn).toBeUndefined()
  })
})
