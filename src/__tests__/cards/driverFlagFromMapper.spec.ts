import { mapBusToCard, mapEquipmentToCard, mapListingToCard } from '../../utils/mappers'

/**
 * The cards read `item.withDriver`; the mappers fill it from the field the server sends:
 * `withDriver` for cars and buses, `withOperator` for equipment.
 */
describe('who drives a rented vehicle, on the mapped item', () => {
  it.each([
    ['a car with a driver', mapListingToCard({ id: '1', withDriver: true }), true],
    ['a car whose flag is not a boolean', mapListingToCard({ id: '1', withDriver: 'yes' }), false],
    ['a bus with a driver', mapBusToCard({ id: '1', withDriver: true }), true],
    ['equipment with its operator', mapEquipmentToCard({ id: '1', withOperator: true }), true],
    ["equipment with a car's flag", mapEquipmentToCard({ id: '1', withDriver: true }), false],
  ])('%s', (_case, item, withDriver) => {
    expect(item.withDriver).toBe(withDriver)
  })
})
